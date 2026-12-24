import { NextResponse, type NextRequest } from 'next/server';

/**
 * Route guard (Next.js 16 "proxy", formerly middleware.ts).
 * Redirects to /login?next=... when the session cookie is absent on protected
 * routes. It only checks that the cookie exists; it never reads its value.
 * Expired sessions and wrong roles are handled client-side via GET /v1/auth/me.
 */
const SESSION_COOKIE = 'ftn_session';

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = request.nextUrl.clone();
  const next = request.nextUrl.pathname + request.nextUrl.search;
  url.pathname = '/login';
  url.search = `?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/verification/:path*', '/farmer/:path*', '/buyer/:path*'],
};
