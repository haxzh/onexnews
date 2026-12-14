import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { isAdminRequest } from "@/lib/admin-auth";
import { articleInput } from "@/lib/article-schema";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: NextRequest, context: Context) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid article id." }, { status: 400 });
  const parsed = articleInput.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid article." }, { status: 400 });
  const db = await getDb();
  const duplicate = await db.collection("articles").findOne({ slug: parsed.data.slug, _id: { $ne: new ObjectId(id) } });
  if (duplicate) return NextResponse.json({ error: "This slug is already in use." }, { status: 409 });
  const now = new Date();
  const result = await db.collection("articles").updateOne({ _id: new ObjectId(id) }, { $set: { ...parsed.data, updatedAt: now, publishedAt: parsed.data.status === "published" ? now : null } });
  if (!result.matchedCount) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  await invalidateNewsroomCache();
  return NextResponse.json({ success: true });
}
export async function DELETE(_request: NextRequest, context: Context) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid article id." }, { status: 400 });
  const db = await getDb();
  const result = await db.collection("articles").deleteOne({ _id: new ObjectId(id) });
  if (!result.deletedCount) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  await invalidateNewsroomCache();
  return NextResponse.json({ success: true });
}
