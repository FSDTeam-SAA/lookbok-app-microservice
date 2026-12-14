import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Cheap first gate: no session cookie → straight to the login page.
// The dashboard layout still verifies the session with GET /api/auth/me.
const SESSION_COOKIE = "lb_session"; // must match the backend's cookie name

export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Every /admin page except the login page itself.
  matcher: ["/admin", "/admin/((?!login).*)"],
};
