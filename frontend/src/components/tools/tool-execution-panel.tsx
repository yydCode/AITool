"use client";

import { FormEvent, useState } from "react";

import { useToolExecution } from "@/hooks/use-tool-execution";
import { ToolDetail } from "@/types/contracts";

export function ToolExecutionPanel({ tool }: { tool: ToolDetail }) {
  const [prompt, setPrompt] = useState("");
  const { execute, output, isStreaming, error, requestId, latencyMs, usage } =
    useToolExecution(tool.slug);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await execute(prompt, tool.default_model);
  };

  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <form className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4" onSubmit={submit}>
        <h2 className="text-base font-semibold text-zinc-900">输入</h2>
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          className="h-48 w-full rounded-md border border-zinc-300 p-3 text-sm"
          placeholder="输入提示词..."
          required
        />
        <button
          type="submit"
          disabled={isStreaming}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-60"
        >
          {isStreaming ? "执行中..." : "执行工具"}
        </button>
      </form>

      <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4">
        <h2 className="text-base font-semibold text-zinc-900">输出</h2>
        <pre
          data-testid="tool-output"
          className="h-48 overflow-auto whitespace-pre-wrap rounded-md bg-zinc-50 p-3 text-sm text-zinc-800"
        >
          {output || "等待执行..."}
        </pre>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="text-xs text-zinc-500">
          {requestId ? <p>Request ID: {requestId}</p> : null}
          {latencyMs !== null ? <p>Latency: {latencyMs} ms</p> : null}
          {usage ? (
            <p>
              Usage: in {usage.input_tokens} / out {usage.output_tokens} / cost {usage.cost}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
