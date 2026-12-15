import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { timingSafeEqual } from "node:crypto";
export const ADMIN_COOKIE = "onexnews_admin";
export type AdminRole = "admin" | "editor";
export type AdminSession = { email: string; role: AdminRole };
function secret() {
  const value = process.env.ADMIN_JWT_SECRET;
  if (!value || value.length < 32) throw new Error("ADMIN_JWT_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(value);
}
export function checkAdminCredentials(email: string, password: string): AdminSession | null {
  const safeEqual = (a: string, b: string) => {
    const aa = Buffer.from(a); const bb = Buffer.from(b);
    return aa.length === bb.length && timingSafeEqual(aa, bb);
  };
  const normalizedEmail = email.trim().toLowerCase();
  const adminEmail = process.env.ADMIN_EMAIL || "";
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  if (adminEmail && adminPassword &&
      safeEqual(normalizedEmail, adminEmail.trim().toLowerCase()) &&
      safeEqual(password, adminPassword)) {
    return { email: normalizedEmail, role: "admin" };
  }

  const editorEmail = process.env.EDITOR_EMAIL || "";
  const editorPassword = process.env.EDITOR_PASSWORD || "";
  if (editorEmail && editorPassword &&
      safeEqual(normalizedEmail, editorEmail.trim().toLowerCase()) &&
      safeEqual(password, editorPassword)) {
    return { email: normalizedEmail, role: "editor" };
  }

  return null;
}
export async function createAdminToken(session: AdminSession) {
  return new SignJWT({ role: session.role, email: session.email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret());
}
export async function getAdminSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if ((payload.role !== "admin" && payload.role !== "editor") || typeof payload.email !== "string") return null;
    return { role: payload.role, email: payload.email };
  } catch {
    return null;
  }
}
export async function isAdminRequest() {
  return (await getAdminSession()) !== null;
}
export async function isAdministratorRequest() {
  return (await getAdminSession())?.role === "admin";
}
