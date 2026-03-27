"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { env } from "@/config/env";
import { clearStoredAuth, getStoredToken } from "@/lib/auth-storage";
import {
  SSEDoneEvent,
  SSEErrorEvent,
  SSEStartEvent,
  ToolAsset,
  ToolExecuteRequest,
} from "@/types/contracts";
import type { Locale } from "@/types/marketing";

interface ToolExecutionState {
  output: string;
  outputAssets: ToolAsset[];
  isStreaming: boolean;
  requestId: string | null;
  latencyMs: number | null;
  error: string | null;
  usage: SSEDoneEvent["usage"] | null;
  providerTrace: NonNullable<SSEDoneEvent["provider_trace"]> | null;
}

interface ToolExecutionMessages {
  loginRequired: string;
  requestFailed: (status: number) => string;
  parseError: string;
}

export function useToolExecution(toolSlug: string, messages: ToolExecutionMessages, locale: Locale) {
  const [state, setState] = useState<ToolExecutionState>({
    output: "",
    outputAssets: [],
    isStreaming: false,
    requestId: null,
    latencyMs: null,
    error: null,
    usage: null,
    providerTrace: null,
  });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const execute = useCallback(
    async (input: ToolExecuteRequest["input"], model?: string) => {
      const token = getStoredToken();
      if (!token) {
        setState((prev) => ({ ...prev, error: messages.loginRequired }));
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setState({
        output: "",
        outputAssets: [],
        isStreaming: true,
        requestId: null,
        latencyMs: null,
        error: null,
        usage: null,
        providerTrace: null,
      });

      let response: Response;

      try {
        response = await fetch(`${env.apiBaseUrl}/api/v1/tools/${toolSlug}/execute`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "X-Locale": locale,
            "Accept-Language": locale,
          },
          body: JSON.stringify({ input, model }),
          signal: controller.signal,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        setState((prev) => ({
          ...prev,
          isStreaming: false,
          error: messages.requestFailed(500),
        }));
        return;
      }

      if (!response.ok || !response.body) {
        /**
         * 工具执行返回 401 时，最常见原因是浏览器里残留了失效 token。
         *
         * 这里主动清理本地登录态，避免用户继续带着无效 Bearer token 重试，
         * 并统一回到“请重新登录”的提示，而不是只看到生硬的 401 状态码。
         */
        if (response.status === 401) {
          clearStoredAuth();
          setState((prev) => ({
            ...prev,
            isStreaming: false,
            error: messages.loginRequired,
          }));
          return;
        }

        setState((prev) => ({
          ...prev,
          isStreaming: false,
          error: messages.requestFailed(response.status),
        }));
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let currentEvent = "";
      let currentData = "";
      let parseFailed = false;
      let sawTerminalEvent = false;

      const applyEvent = () => {
        if (!currentEvent || !currentData || parseFailed) {
          return;
        }

        let parsed: unknown;

        try {
          parsed = JSON.parse(currentData) as unknown;
        } catch {
          parseFailed = true;
          setState((prev) => ({
            ...prev,
            isStreaming: false,
            error: messages.parseError,
          }));
          return;
        }

        if (currentEvent === "start") {
          const start = parsed as SSEStartEvent;
          setState((prev) => ({ ...prev, requestId: start.request_id }));
        }

        if (currentEvent === "delta") {
          const delta = parsed as { text: string };
          setState((prev) => ({ ...prev, output: prev.output + delta.text }));
        }

        if (currentEvent === "done") {
          const done = parsed as SSEDoneEvent;
          sawTerminalEvent = true;
          setState((prev) => ({
            ...prev,
            isStreaming: false,
            latencyMs: done.latency_ms,
            usage: done.usage,
            outputAssets: done.output_assets,
            providerTrace: done.provider_trace ?? null,
          }));
        }

        if (currentEvent === "error") {
          const error = parsed as SSEErrorEvent;
          sawTerminalEvent = true;
          setState((prev) => ({
            ...prev,
            isStreaming: false,
            requestId: error.request_id,
            error: `${error.code}: ${error.message}`,
          }));
        }
      };

      while (true) {
        try {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line.startsWith("event: ")) {
              currentEvent = line.replace("event: ", "").trim();
            } else if (line.startsWith("data: ")) {
              currentData = line.replace("data: ", "").trim();
            } else if (line.trim() === "") {
              applyEvent();
              currentEvent = "";
              currentData = "";
            }
          }
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }

          setState((prev) => ({
            ...prev,
            isStreaming: false,
            error: messages.parseError,
          }));
          return;
        }
      }

      applyEvent();
      setState((prev) => {
        if (sawTerminalEvent) {
          return { ...prev, isStreaming: false };
        }

        return {
          ...prev,
          isStreaming: false,
          error: prev.error ?? messages.parseError,
        };
      });
    },
    [locale, messages, toolSlug],
  );

  return { ...state, execute };
}
