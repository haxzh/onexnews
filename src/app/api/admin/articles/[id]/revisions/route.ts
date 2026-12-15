import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminRequest } from "@/lib/admin-auth";
import { createArticleRevision, ensureArticleRevisionIndexes } from "@/lib/article-revisions";
import { getDb } from "@/lib/db";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
import { recordAdminActivity } from "@/lib/admin-activity";
import { isSameOrigin } from "@/lib/request-origin";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Context) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid article id." }, { status: 400 });

  try {
    const db = await getDb();
    await ensureArticleRevisionIndexes(db);
    const revisions = await db.collection("articleRevisions")
      .find({ articleId: new ObjectId(id) })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();
    return NextResponse.json({
      revisions: revisions.map(({ _id, snapshot, reason, changedBy, createdAt }) => ({
        id: _id.toString(),
        title: snapshot.title,
        status: snapshot.status,
        reason,
        changedBy,
        createdAt,
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Article revision history lookup failed:", error);
    return NextResponse.json({ error: "Revision history is temporarily unavailable." }, { status: 503 });
  }
}

const restoreSchema = z.object({ revisionId: z.string().refine(ObjectId.isValid, "Invalid revision id.") }).strict();

export async function POST(request: NextRequest, context: Context) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Revision requests must come from this site." }, { status: 403 });
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid article id." }, { status: 400 });

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }
  const parsed = restoreSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid revision." }, { status: 400 });

  try {
    const db = await getDb();
    await ensureArticleRevisionIndexes(db);
    const articleId = new ObjectId(id);
    const [article, revision] = await Promise.all([
      db.collection("articles").findOne({ _id: articleId }),
      db.collection("articleRevisions").findOne({
        _id: new ObjectId(parsed.data.revisionId),
        articleId,
      }),
    ]);
    if (!article) return NextResponse.json({ error: "Article not found." }, { status: 404 });
    if (!revision) return NextResponse.json({ error: "Revision not found for this article." }, { status: 404 });

    const snapshot = revision.snapshot as Record<string, unknown>;
    const duplicate = await db.collection("articles").findOne({
      slug: snapshot.slug,
      _id: { $ne: articleId },
    });
    if (duplicate) return NextResponse.json({ error: "This revision slug is already in use." }, { status: 409 });

    await createArticleRevision(db, articleId, article, "restore");
    const restored = { ...snapshot };
    delete restored._id;
    delete restored.views;
    delete restored.createdAt;
    delete restored.updatedAt;
    await db.collection("articles").updateOne(
      { _id: articleId },
      {
        $set: {
          ...restored,
          status: "draft",
          scheduledAt: null,
          publishedAt: null,
          updatedAt: new Date(),
        },
      },
    );
    await invalidateNewsroomCache();
    await recordAdminActivity(db, "article.revision_restored", "article", id, `Restored revision of “${String(snapshot.title || "article")}” as a draft.`);
    return NextResponse.json({ success: true, restoredAs: "draft" });
  } catch (error) {
    console.error("Article revision restore failed:", error);
    return NextResponse.json({ error: "Article revision could not be restored." }, { status: 503 });
  }
}
