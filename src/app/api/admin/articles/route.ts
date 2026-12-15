import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdminRequest } from "@/lib/admin-auth";
import { articleInput } from "@/lib/article-schema";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
import { recordAdminActivity } from "@/lib/admin-activity";
import { findRecentArticleTitleDuplicate } from "@/lib/article-duplicates";
import { calculateArticleReadTime } from "@/lib/article-excerpt";
import { isSameOrigin } from "@/lib/request-origin";

// export const runtime = "nodejs";

export async function GET() {
  if (!await isAdminRequest()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    const articles = await db.collection("articles").find({}, {
      projection: {
        title: 1,
        slug: 1,
        status: 1,
        category: 1,
        primaryCategory: 1,
        secondaryCategories: 1,
        categories: 1,
        tags: 1,
        author: 1,
        views: 1,
        updatedAt: 1,
        coverImage: 1,
        featured: 1,
      },
    }).sort({ updatedAt: -1 }).limit(200).toArray();
    return NextResponse.json(
      { articles: articles.map((article) => ({ ...article, _id: article._id.toString() })) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Admin article listing failed:", error);
    return NextResponse.json(
      { error: "Unable to connect to the article database. Check MONGODB_URI and the MongoDB Atlas database user's credentials and network access." },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Article requests must come from this site." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  if (!await isAdminRequest()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }

  const parsed = articleInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid article." }, { status: 400 });
  }
  const scheduledAt = parsed.data.status === "scheduled" ? parsed.data.scheduledAt : undefined;
  if (parsed.data.status === "scheduled" && !scheduledAt) {
    return NextResponse.json({ error: "Choose a future publication date and time." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const collection = db.collection("articles");
    const settings = await db.collection<{ _id: string; defaultAuthor?: string }>("siteSettings").findOne(
      { _id: "newsroom" },
      { projection: { defaultAuthor: 1 } },
    );
    const duplicate = await collection.findOne({ slug: parsed.data.slug });
    if (duplicate) {
      return NextResponse.json({ error: "This slug is already in use." }, { status: 409 });
    }
    if (parsed.data.status !== "draft" && await findRecentArticleTitleDuplicate(collection, parsed.data.title)) {
      return NextResponse.json({ error: "A story with this headline was published or scheduled within the last 24 hours." }, { status: 409 });
    }

    const now = new Date();
    const result = await collection.insertOne({
      ...parsed.data,
      readTimeMinutes: calculateArticleReadTime(parsed.data.content),
      author: parsed.data.author === "ONEXNEWS Desk" && typeof settings?.defaultAuthor === "string"
        ? settings.defaultAuthor
        : parsed.data.author,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      views: 0,
      createdAt: now,
      updatedAt: now,
      publishedAt: parsed.data.status === "published" ? now : null,
    });

    if (parsed.data.status !== "draft") await invalidateNewsroomCache();
    await recordAdminActivity(db, "article.created", "article", result.insertedId.toString(), `Created “${parsed.data.title}” as ${parsed.data.status}.`);
    return NextResponse.json({ success: true, id: result.insertedId.toString() }, { status: 201 });
  } catch (error) {
    console.error("Admin article creation failed:", error);
    return NextResponse.json(
      { error: "Article could not be saved because the database is unavailable. Verify your MongoDB Atlas connection string, database username/password, and Network Access settings." },
      { status: 503 }
    );
  }
}
