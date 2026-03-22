import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getLocaleFromPathname } from "@/lib/i18n";

export function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-locale", getLocaleFromPathname(request.nextUrl.pathname));
  requestHeaders.set("x-locale-pathname", request.nextUrl.pathname);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
