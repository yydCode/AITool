"use client";

import { useCallback, useState } from "react";

import { env } from "@/config/env";
import { getStoredToken } from "@/lib/auth-storage";
import { SSEDoneEvent, SSEErrorEvent, SSEStartEvent } from "@/types/contracts";

interface ToolExecutionState {
  output: string;
  isStreaming: boolean;
  requestId: string | null;
  latencyMs: number | null;
  error: string | null;
  usage: SSEDoneEvent["usage"] | null;
}

export function useToolExecution(toolSlug: string) {
  const [state, setState] = useState<ToolExecutionState>({
    output: "",
    isStreaming: false,
    requestId: null,
    latencyMs: null,
    error: null,
    usage: null,
  });

  const execute = useCallback(
    async (prompt: string, model?: string) => {
      const token = getStoredToken();
      if (!token) {
        setState((prev) => ({ ...prev, error: "请先登录后再执行工具。" }));
        return;
      }

      setState({
        output: "",
        isStreaming: true,
        requestId: null,
        latencyMs: null,
        error: null,
        usage: null,
      });

      const response = await fetch(`${env.apiBaseUrl}/api/v1/tools/${toolSlug}/execute`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ input: { prompt }, model }),
      });

      if (!response.ok || !response.body) {
        setState((prev) => ({
          ...prev,
          isStreaming: false,
          error: `请求失败（${response.status}）`,
        }));
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let currentEvent = "";
      let currentData = "";

      const applyEvent = () => {
        if (!currentEvent || !currentData) {
          return;
        }

        const parsed = JSON.parse(currentData) as unknown;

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
          setState((prev) => ({
            ...prev,
            isStreaming: false,
            latencyMs: done.latency_ms,
            usage: done.usage,
          }));
        }

        if (currentEvent === "error") {
          const error = parsed as SSEErrorEvent;
          setState((prev) => ({
            ...prev,
            isStreaming: false,
            requestId: error.request_id,
            error: `${error.code}: ${error.message}`,
          }));
        }
      };

      while (true) {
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
      }

      setState((prev) => ({ ...prev, isStreaming: false }));
    },
    [toolSlug],
  );

  return { ...state, execute };
}
