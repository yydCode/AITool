import Link from "next/link";

/**
 * 服务根路径仅用于运维引导：
 * - 官方后台入口在 `/admin`；
 * - 业务侧 CMS 健康探活走 `/health`。
 */
export default function HomePage() {
  return (
    <main className="landing">
      <section className="card">
        <h1>Payload CMS</h1>
        <p>后台管理入口已经切换为官方 Payload Admin。</p>
        <div className="actions">
          <Link href="/admin/login">管理员登录</Link>
          <Link href="/admin">进入后台</Link>
          <Link href="/health">健康检查</Link>
        </div>
      </section>
    </main>
  );
}
