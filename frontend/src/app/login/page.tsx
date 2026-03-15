import { AuthForm } from "@/components/auth/auth-form";

export default function LoginPage() {
  return (
    <section className="mx-auto max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold text-zinc-900">登录</h1>
      <p className="mt-2 text-sm text-zinc-600">登录后可执行 text-generator 并查看用量。</p>
      <div className="mt-6">
        <AuthForm mode="login" />
      </div>
    </section>
  );
}
