import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, checkAdminCredentials, createAdminToken } from "@/lib/admin-auth";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request-origin";
export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) return NextResponse.json({ error: "Login requests must come from this site." }, { status: 403 });
    const limit = await checkPublicRateLimit(request, "admin-login", 5, 15 * 60);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait before trying again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
      );
    }
    let input: unknown;
    try {
      input = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const body = input as Record<string, unknown>;
    if (typeof body.email !== "string" || typeof body.password !== "string") {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const session = checkAdminCredentials(body.email, body.password);
    if (!session) return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    const token = await createAdminToken(session);
    const response = NextResponse.json({ success: true, role: session.role });
    response.cookies.set(ADMIN_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
    return response;
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json({ error: "Admin login is not configured correctly." }, { status: 500 });
  }
}
