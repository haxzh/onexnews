import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import { ensureArticleEngagementIndexes, recordArticleView } from "@/lib/article-views";

type Context = { params: Promise<{ slug: string }> };

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

const requestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("view"),
    sessionId: z.string().uuid(),
  }).strict(),
  z.object({
    action: z.enum(["like", "bookmark"]),
    active: z.boolean(),
    sessionId: z.string().uuid(),
  }).strict(),
]);

function jsonResponse(body: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

function hashSessionId(sessionId: string) {
  return createHash("sha256").update(sessionId).digest("hex");
}

export async function POST(request: NextRequest, context: Context) {
  if (!isSameOrigin(request)) {
    return jsonResponse({ error: "Engagement requests must come from this site." }, 403);
  }

  const limit = await checkPublicRateLimit(request, "article-engagement", 60, 60);
  if (!limit.allowed) {
    return jsonResponse(
      { error: "Too many engagement requests. Please wait before trying again." },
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

  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) {
    return jsonResponse({ error: parsed.error.issues[0]?.message || "Invalid engagement request." }, 400);
  }

  try {
    const { slug } = await context.params;
    const db = await getDb();
    const article = await db.collection("articles").findOne({ slug, status: "published" }, { projection: { _id: 1 } });
    if (!article) return jsonResponse({ error: "Article not found." }, 404);

    await ensureArticleEngagementIndexes(db);
    const visitorHash = hashSessionId(parsed.data.sessionId);
    let viewRecorded = false;

    if (parsed.data.action === "view") {
      viewRecorded = await recordArticleView(db, article._id, visitorHash);
    } else {
      const { action, active } = parsed.data;
      const collection = db.collection("articleEngagements");
      const filter = { articleId: article._id, visitorHash, action };
      if (active) {
        try {
          await collection.updateOne(
            filter,
            { $setOnInsert: { ...filter, createdAt: new Date() } },
            { upsert: true },
          );
        } catch (error) {
          if (!isDuplicateKeyError(error)) throw error;
        }
      } else {
        await collection.deleteOne(filter);
      }
    }

    const collection = db.collection("articleEngagements");
    const [likes, bookmarks, liked, bookmarked] = await Promise.all([
      collection.countDocuments({ articleId: article._id, action: "like" }),
      collection.countDocuments({ articleId: article._id, action: "bookmark" }),
      collection.findOne({ articleId: article._id, visitorHash, action: "like" }, { projection: { _id: 1 } }),
      collection.findOne({ articleId: article._id, visitorHash, action: "bookmark" }, { projection: { _id: 1 } }),
    ]);

    return jsonResponse({
      likes,
      bookmarks,
      liked: Boolean(liked),
      bookmarked: Boolean(bookmarked),
      viewRecorded,
    });
  } catch (error) {
    console.error("Article engagement error:", error);
    return jsonResponse({ error: "Article engagement is temporarily unavailable." }, 503);
  }
}
