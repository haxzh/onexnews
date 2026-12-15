import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminRequest } from "@/lib/admin-auth";
import { createArticleRevision } from "@/lib/article-revisions";
import { getDb } from "@/lib/db";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
import { ensureScheduledArticleIndex } from "@/lib/scheduled-articles";
import { recordAdminActivity } from "@/lib/admin-activity";
import { isSameOrigin } from "@/lib/request-origin";

type Context = { params: Promise<{ id: string }> };
const scheduleSchema = z.object({
  scheduledAt: z.string().datetime().refine((value) => new Date(value).getTime() > Date.now(), "Choose a future publication time."),
}).strict();

export async function PATCH(request: NextRequest, context: Context) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Schedule requests must come from this site." }, { status: 403 });
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid article id." }, { status: 400 });

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }
  const parsed = scheduleSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid scheduled publication time." }, { status: 400 });
  }

  try {
    const db = await getDb();
    await ensureScheduledArticleIndex(db);
    const articleId = new ObjectId(id);
    const article = await db.collection("articles").findOne({ _id: articleId });
    if (!article) return NextResponse.json({ error: "Article not found." }, { status: 404 });
    if (article.status === "published") {
      return NextResponse.json({ error: "Published stories cannot be scheduled again." }, { status: 409 });
    }

    await createArticleRevision(db, articleId, article, "schedule");
    await db.collection("articles").updateOne(
      { _id: articleId },
      {
        $set: {
          status: "scheduled",
          scheduledAt: new Date(parsed.data.scheduledAt),
          publishedAt: null,
          updatedAt: new Date(),
        },
      },
    );
    await recordAdminActivity(db, "article.scheduled", "article", id, `Scheduled “${article.title}” for ${parsed.data.scheduledAt}.`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Article scheduling failed:", error);
    return NextResponse.json({ error: "Article could not be scheduled." }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Schedule requests must come from this site." }, { status: 403 });
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid article id." }, { status: 400 });

  try {
    const db = await getDb();
    await ensureScheduledArticleIndex(db);
    const articleId = new ObjectId(id);
    const article = await db.collection("articles").findOne({ _id: articleId, status: "scheduled" });
    if (!article) return NextResponse.json({ error: "Scheduled article not found." }, { status: 404 });
    await createArticleRevision(db, articleId, article, "schedule");
    await db.collection("articles").updateOne(
      { _id: articleId },
      { $set: { status: "draft", scheduledAt: null, updatedAt: new Date() } },
    );
    await invalidateNewsroomCache();
    await recordAdminActivity(db, "article.schedule_cancelled", "article", id, `Cancelled scheduled publication for “${article.title}”.`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Scheduled article cancellation failed:", error);
    return NextResponse.json({ error: "Scheduled publication could not be cancelled." }, { status: 503 });
  }
}
