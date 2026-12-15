import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { isAdministratorRequest, isAdminRequest } from "@/lib/admin-auth";
import { articleInput } from "@/lib/article-schema";
import { createArticleRevision } from "@/lib/article-revisions";
import { recordAdminActivity } from "@/lib/admin-activity";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
import { findRecentArticleTitleDuplicate } from "@/lib/article-duplicates";
import { calculateArticleReadTime } from "@/lib/article-excerpt";
import { isSameOrigin } from "@/lib/request-origin";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: NextRequest, context: Context) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Article requests must come from this site." }, { status: 403 });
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
    const [previous, settings] = await Promise.all([
      collection.findOne({ _id: articleId }),
      db.collection<{ _id: string; defaultAuthor?: string }>("siteSettings").findOne(
        { _id: "newsroom" },
        { projection: { defaultAuthor: 1 } },
      ),
    ]);
    if (!previous) return NextResponse.json({ error: "Article not found." }, { status: 404 });
    const duplicate = await collection.findOne({ slug: parsed.data.slug, _id: { $ne: articleId } });
    if (duplicate) return NextResponse.json({ error: "This slug is already in use." }, { status: 409 });
    if (
      parsed.data.status !== "draft"
      && await findRecentArticleTitleDuplicate(collection, parsed.data.title, articleId)
    ) {
      return NextResponse.json({ error: "A story with this headline was published or scheduled within the last 24 hours." }, { status: 409 });
    }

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
          categories: Array.isArray(previous.categories) ? previous.categories : parsed.data.categories,
          readTimeMinutes: calculateArticleReadTime(parsed.data.content),
          author: parsed.data.author === "ONEXNEWS Desk" && typeof settings?.defaultAuthor === "string"
            ? settings.defaultAuthor
            : parsed.data.author,
          scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
          updatedAt: now,
          publishedAt,
        },
      },
    );
    if (!result.matchedCount) return NextResponse.json({ error: "Article not found." }, { status: 404 });
    await invalidateNewsroomCache();
    await recordAdminActivity(db, "article.updated", "article", id, `Updated “${parsed.data.title}” as ${parsed.data.status}.`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin article update failed:", error);
    return NextResponse.json({ error: "Article could not be updated." }, { status: 503 });
  }
}
export async function DELETE(_request: NextRequest, context: Context) {
  if (!isSameOrigin(_request)) return NextResponse.json({ error: "Article requests must come from this site." }, { status: 403 });
  if (!await isAdministratorRequest()) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid article id." }, { status: 400 });
  const db = await getDb();
  const articleId = new ObjectId(id);
  const article = await db.collection("articles").findOne({ _id: articleId }, { projection: { title: 1 } });
  if (!article) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  const result = await db.collection("articles").deleteOne({ _id: articleId });
  if (!result.deletedCount) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  await invalidateNewsroomCache();
  await recordAdminActivity(db, "article.deleted", "article", id, `Deleted “${article.title}”.`);
  return NextResponse.json({ success: true });
}
