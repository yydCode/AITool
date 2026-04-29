"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { clearStoredAuth, getStoredToken } from "@/lib/auth-storage";
import { buildJobEventsUrl, createJob } from "@/services/jobs";
import {
  SSEDoneEvent,
  SSEErrorEvent,
  SSEProgressEvent,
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

export type ToolExecutionSnapshot = ToolExecutionState;

interface ToolExecutionMessages {
  loginRequired: string;
  requestFailed: (status: number) => string;
  parseError: string;
}

interface UseToolExecutionOptions {
  initialState?: ToolExecutionSnapshot | null;
  onStateChange?: (state: ToolExecutionSnapshot) => void;
}

function createDefaultToolExecutionState(initialState?: ToolExecutionSnapshot | null): ToolExecutionState {
  return {
    output: initialState?.output ?? "",
    outputAssets: initialState?.outputAssets ?? [],
    isStreaming: initialState?.isStreaming ?? false,
    requestId: initialState?.requestId ?? null,
    latencyMs: initialState?.latencyMs ?? null,
    error: initialState?.error ?? null,
    usage: initialState?.usage ?? null,
    providerTrace: initialState?.providerTrace ?? null,
  };
}

export function useToolExecution(
  capabilitySlug: string,
  messages: ToolExecutionMessages,
  locale: Locale,
  options: UseToolExecutionOptions = {},
) {
  const { initialState = null, onStateChange } = options;
  const [state, setState] = useState<ToolExecutionState>(() => createDefaultToolExecutionState(initialState));
  const abortRef = useRef<AbortController | null>(null);
  const onStateChangeRef = useRef(onStateChange);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  useEffect(() => {
    /**
     * 将外部回调放进 ref，仅在执行状态真正变化时通知外层。
     *
     * 这样可以避免父组件每次 render 传入新函数引用时触发“伪变化”，
     * 防止统一工作台受控模式下出现不必要的状态回写与重复渲染。
     */
    onStateChangeRef.current?.(state);
  }, [state]);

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
        const job = await createJob(capabilitySlug, input, token, locale, model);
        response = await fetch(buildJobEventsUrl(job.id), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "X-Locale": locale,
            "Accept-Language": locale,
          },
          signal: controller.signal,
        });
        setState((prev) => ({ ...prev, requestId: job.request_id }));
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

        if (currentEvent === "progress") {
          const progress = parsed as SSEProgressEvent;
          setState((prev) => ({ ...prev, requestId: progress.request_id }));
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
    [capabilitySlug, locale, messages],
  );

  return { ...state, execute };
}
