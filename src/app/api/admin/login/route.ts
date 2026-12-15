import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, checkAdminCredentials, createAdminToken } from "@/lib/admin-auth";
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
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
