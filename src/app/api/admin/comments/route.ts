import { ObjectId, type Filter } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminRequest, isAdministratorRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { ensureCommentIndexes } from "@/lib/article-comments";
import { recordAdminActivity } from "@/lib/admin-activity";
import { isSameOrigin } from "@/lib/request-origin";

type CommentStatus = "pending" | "approved" | "rejected";
type CommentRecord = {
  _id: ObjectId;
  articleId: ObjectId;
  name: string;
  body: string;
  status: CommentStatus;
  createdAt: Date;
};
const commentStatuses = ["pending", "approved", "rejected"] as const;

const moderationSchema = z.object({
  id: z.string().refine(ObjectId.isValid, "Invalid comment id."),
  status: z.enum(["approved", "rejected"]),
}).strict();

export async function GET(request: NextRequest) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const requestedStatus = request.nextUrl.searchParams.get("status");
  const status = commentStatuses.find((candidate) => candidate === requestedStatus);
  if (requestedStatus && !status) {
    return NextResponse.json({ error: "Invalid comment status." }, { status: 400 });
  }

  const requestedPage = Number(request.nextUrl.searchParams.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = 30;
  try {
    const db = await getDb();
    await ensureCommentIndexes(db);
    const filter: Filter<CommentRecord> = status ? { status } : {};
    const collection = db.collection<CommentRecord>("comments");
    const [comments, total] = await Promise.all([
      collection.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      collection.countDocuments(filter),
    ]);

    const articleIds = [...new Set(comments.map((comment) => comment.articleId.toString()))].map((id) => new ObjectId(id));
    const articles = articleIds.length
      ? await db.collection<{ _id: ObjectId; title: string; slug: string }>("articles")
        .find({ _id: { $in: articleIds } }, { projection: { title: 1, slug: 1 } })
        .toArray()
      : [];
    const articleById = new Map(articles.map((article) => [article._id.toString(), article]));

    return NextResponse.json({
      comments: comments.map((comment) => ({
        id: comment._id.toString(),
        name: comment.name,
        body: comment.body,
        status: comment.status,
        createdAt: comment.createdAt,
        article: articleById.get(comment.articleId.toString()) || null,
      })),
      total,
      page,
      pages: Math.ceil(total / limit),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin comments lookup failed:", error);
    return NextResponse.json({ error: "Unable to load comments." }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Moderation requests must come from this site." }, { status: 403 });
  if (!await isAdministratorRequest()) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }
  const parsed = moderationSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid moderation request." }, { status: 400 });
  }

  try {
    const db = await getDb();
    await ensureCommentIndexes(db);
    const result = await db.collection("comments").updateOne(
      { _id: new ObjectId(parsed.data.id) },
      { $set: { status: parsed.data.status, moderatedAt: new Date() } },
    );
    if (!result.matchedCount) return NextResponse.json({ error: "Comment not found." }, { status: 404 });
    await recordAdminActivity(db, `comment.${parsed.data.status}`, "comment", parsed.data.id, `Set comment ${parsed.data.id} to ${parsed.data.status}.`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Comment moderation failed:", error);
    return NextResponse.json({ error: "Comment could not be moderated." }, { status: 503 });
  }
}
