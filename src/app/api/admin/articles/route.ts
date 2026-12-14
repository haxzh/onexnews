import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { isAdminRequest } from "@/lib/admin-auth";
import { articleInput } from "@/lib/article-schema";
export const runtime = "nodejs";
export async function GET() {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = await getDb();
  const articles = await db.collection("articles").find({}).sort({ updatedAt: -1 }).limit(200).toArray();
  return NextResponse.json({ articles: articles.map(a => ({ ...a, _id: a._id.toString() })) });
}
export async function POST(request: NextRequest) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = articleInput.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid article." }, { status: 400 });
  const db = await getDb();
  const duplicate = await db.collection("articles").findOne({ slug: parsed.data.slug });
  if (duplicate) return NextResponse.json({ error: "This slug is already in use." }, { status: 409 });
  const now = new Date();
  const result = await db.collection("articles").insertOne({ ...parsed.data, views: 0, createdAt: now, updatedAt: now, publishedAt: parsed.data.status === "published" ? now : null });
  return NextResponse.json({ success: true, id: result.insertedId.toString() }, { status: 201 });
}
