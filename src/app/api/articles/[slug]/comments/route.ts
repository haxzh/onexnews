import { NextRequest, NextResponse } from "next/server";
import type { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request-origin";
import { ensureCommentIndexes } from "@/lib/article-comments";

type Context = { params: Promise<{ slug: string }> };
type CommentRecord = {
  _id: ObjectId;
  articleId: ObjectId;
  name: string;
  body: string;
  status: "pending" | "approved" | "rejected";
  createdAt: Date;
};

const commentSchema = z.object({
  name: z.string().trim().min(2, "Enter a name between 2 and 60 characters.").max(60),
  body: z.string().trim().min(10, "Comments must be at least 10 characters.").max(2000),
}).strict();

function jsonResponse(body: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export async function GET(request: NextRequest, context: Context) {
  try {
    const { slug } = await context.params;
    const db = await getDb();
    const article = await db.collection("articles").findOne(
      { slug, status: "published" },
      { projection: { _id: 1 } },
    );
    if (!article) return jsonResponse({ error: "Article not found." }, 404);

    await ensureCommentIndexes(db);
    const requestedPage = Number(request.nextUrl.searchParams.get("page") || 1);
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const limit = 20;
    const collection = db.collection<CommentRecord>("comments");
    const [comments, total] = await Promise.all([
      collection.find({ articleId: article._id, status: "approved" })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      collection.countDocuments({ articleId: article._id, status: "approved" }),
    ]);

    return jsonResponse({
      comments: comments.map(({ _id, name, body, createdAt }) => ({
        id: _id.toString(),
        name,
        body,
        createdAt,
      })),
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Public comments lookup failed:", error);
    return jsonResponse({ error: "Comments are temporarily unavailable." }, 503);
  }
}

export async function POST(request: NextRequest, context: Context) {
  if (!isSameOrigin(request)) return jsonResponse({ error: "Comment requests must come from this site." }, 403);

  const limit = await checkPublicRateLimit(request, "article-comment", 5, 600);
  if (!limit.allowed) {
    return jsonResponse(
      { error: "Too many comments submitted. Please wait before trying again." },
      429,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return jsonResponse({ error: "Request body must contain valid JSON." }, 400);
  }
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) {
    return jsonResponse({ error: parsed.error.issues[0]?.message || "Enter a valid comment." }, 400);
  }

  try {
    const { slug } = await context.params;
    const db = await getDb();
    const article = await db.collection("articles").findOne(
      { slug, status: "published" },
      { projection: { _id: 1 } },
    );
    if (!article) return jsonResponse({ error: "Article not found." }, 404);

    await ensureCommentIndexes(db);
    await db.collection("comments").insertOne({
      articleId: article._id,
      name: parsed.data.name,
      body: parsed.data.body,
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    return jsonResponse({ message: "Thanks. Your comment is awaiting moderator approval." }, 201);
  } catch (error) {
    console.error("Comment submission failed:", error);
    return jsonResponse({ error: "Your comment could not be saved right now." }, 503);
  }
}
