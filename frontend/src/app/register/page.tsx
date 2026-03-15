import { AuthForm } from "@/components/auth/auth-form";

export default function RegisterPage() {
  return (
    <section className="mx-auto max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-semibold text-zinc-900">注册</h1>
      <p className="mt-2 text-sm text-zinc-600">创建账号后即可使用首批工具。</p>
      <div className="mt-6">
        <AuthForm mode="register" />
      </div>
    </section>
  );
}
