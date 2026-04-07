"use client";

import { ArrowRight } from "lucide-react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { localizePath } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import type { AuthPageContent, Locale } from "@/types/marketing";

interface AuthFormProps {
  mode: "login" | "register";
  locale: Locale;
  copy: AuthPageContent["form"];
}

export function AuthForm({ mode, locale, copy }: AuthFormProps) {
  const router = useRouter();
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
      router.push(localizePath(locale, "/workspace"));
    } catch {
      setError(copy.errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="grid gap-5" onSubmit={onSubmit}>
      {mode === "register" ? (
        <label className="grid gap-3 text-sm font-semibold text-white/90">
          <span>{copy.nameLabel}</span>
          <input
            className="v0-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={copy.nameLabel}
            required
          />
        </label>
      ) : null}

      <label className="grid gap-3 text-sm font-semibold text-white/90">
        <span>{copy.emailLabel}</span>
        <input
          type="email"
          className="v0-input"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={copy.emailLabel}
          required
        />
      </label>

      <label className="grid gap-3 text-sm font-semibold text-white/90">
        <span>{copy.passwordLabel}</span>
        <input
          type="password"
          className="v0-input"
          value={password}
          minLength={8}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          required
        />
      </label>

      {error ? (
        <div
          role="alert"
          className="animate-in slide-in-from-top-2 rounded-[20px] border border-red-400/30 bg-gradient-to-br from-red-500/20 to-red-600/10 px-5 py-4 text-sm font-medium text-red-200 shadow-lg"
        >
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="v0-btn v0-btn-primary v0-shimmer group mt-3 w-full justify-center transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-65 hover:scale-[1.02] hover:shadow-xl"
      >
        {submitting ? (
          <>
            <span className="animate-pulse">{copy.submitSubmitting}</span>
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-[color:var(--v0-accent-dark)] border-t-transparent"></div>
          </>
        ) : (
          <>
            {copy.submitIdle}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </>
        )}
      </button>
    </form>
  );
}
