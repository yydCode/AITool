"use client";

import { FormEvent, useState } from "react";

import { useAuth } from "@/hooks/use-auth";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const { login, register } = useAuth();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === "login") {
        await login({ email, password });
      } else {
        await register({ email, name, password });
      }
      window.location.href = "/tools";
    } catch {
      setError("认证失败，请检查输入信息。\n");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      {mode === "register" ? (
        <label className="block text-sm text-zinc-700">
          用户名
          <input
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </label>
      ) : null}

      <label className="block text-sm text-zinc-700">
        邮箱
        <input
          type="email"
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>

      <label className="block text-sm text-zinc-700">
        密码
        <input
          type="password"
          className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2"
          value={password}
          minLength={8}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-zinc-900 px-3 py-2 text-white disabled:opacity-60"
      >
        {submitting ? "提交中..." : mode === "login" ? "登录" : "注册"}
      </button>
    </form>
  );
}
