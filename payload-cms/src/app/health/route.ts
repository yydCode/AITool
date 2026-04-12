import { NextResponse } from "next/server";

/**
 * CMS 服务健康检查：
 * - 保持与历史自定义服务一致，便于脚本和运维探活复用。
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: "ok",
    service: "payload-cms",
  });
}
