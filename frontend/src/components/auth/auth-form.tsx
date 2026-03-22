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
      router.push(localizePath(locale, "/tools"));
    } catch {
      setError(copy.errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      {mode === "register" ? (
        <label className="grid gap-2 text-sm font-medium text-white/82">
          <span>{copy.nameLabel}</span>
          <input className="v0-input" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
      ) : null}

      <label className="grid gap-2 text-sm font-medium text-white/82">
        <span>{copy.emailLabel}</span>
        <input type="email" className="v0-input" value={email} onChange={(event) => setEmail(event.target.value)} required />
      </label>

      <label className="grid gap-2 text-sm font-medium text-white/82">
        <span>{copy.passwordLabel}</span>
        <input type="password" className="v0-input" value={password} minLength={8} onChange={(event) => setPassword(event.target.value)} required />
      </label>

      {error ? <p className="rounded-[18px] border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p> : null}

      <button type="submit" disabled={submitting} className="v0-btn v0-btn-primary v0-shimmer mt-2 w-full justify-center disabled:cursor-not-allowed disabled:opacity-65">
        {submitting ? copy.submitSubmitting : copy.submitIdle}
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
