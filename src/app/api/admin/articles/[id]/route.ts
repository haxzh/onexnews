import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { isAdministratorRequest, isAdminRequest } from "@/lib/admin-auth";
import { articleInput } from "@/lib/article-schema";
import { createArticleRevision } from "@/lib/article-revisions";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: NextRequest, context: Context) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid article id." }, { status: 400 });
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }
  const parsed = articleInput.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid article." }, { status: 400 });
  const scheduledAt = parsed.data.status === "scheduled" ? parsed.data.scheduledAt : undefined;
  if (parsed.data.status === "scheduled" && !scheduledAt) {
    return NextResponse.json({ error: "Choose a future publication date and time." }, { status: 400 });
  }
  try {
    const db = await getDb();
    const collection = db.collection("articles");
    const articleId = new ObjectId(id);
    const previous = await collection.findOne({ _id: articleId });
    if (!previous) return NextResponse.json({ error: "Article not found." }, { status: 404 });
    const duplicate = await collection.findOne({ slug: parsed.data.slug, _id: { $ne: articleId } });
    if (duplicate) return NextResponse.json({ error: "This slug is already in use." }, { status: 409 });

    await createArticleRevision(db, articleId, previous, "edit");
    const now = new Date();
    const publishedAt = parsed.data.status === "published"
      ? previous.status === "published" && previous.publishedAt ? previous.publishedAt : now
      : null;
    const result = await collection.updateOne(
      { _id: articleId },
      {
        $set: {
          ...parsed.data,
          scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
          updatedAt: now,
          publishedAt,
        },
      },
    );
    if (!result.matchedCount) return NextResponse.json({ error: "Article not found." }, { status: 404 });
    await invalidateNewsroomCache();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin article update failed:", error);
    return NextResponse.json({ error: "Article could not be updated." }, { status: 503 });
  }
}
export async function DELETE(_request: NextRequest, context: Context) {
  if (!await isAdministratorRequest()) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid article id." }, { status: 400 });
  const db = await getDb();
  const result = await db.collection("articles").deleteOne({ _id: new ObjectId(id) });
  if (!result.deletedCount) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  await invalidateNewsroomCache();
  return NextResponse.json({ success: true });
}
