import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { recordAdminActivity } from "@/lib/admin-activity";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
import { isSameOrigin } from "@/lib/request-origin";

const homepageInput = z.object({
  featuredArticleIds: z.array(z.string().refine(ObjectId.isValid, "Invalid article id.")).max(7).refine(
    (ids) => new Set(ids).size === ids.length,
    "Select each featured story only once.",
  ),
}).strict();
type HomepageSettingsRecord = { _id: string; featuredArticleIds?: string[] };

export async function GET() {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const db = await getDb();
    const [config, articles] = await Promise.all([
      db.collection<HomepageSettingsRecord>("siteSettings").findOne({ _id: "homepage" }),
      db.collection("articles").find(
        { status: "published" },
        { projection: { title: 1, category: 1, slug: 1, featured: 1, publishedAt: 1 } },
      ).sort({ featured: -1, publishedAt: -1, createdAt: -1 }).limit(100).toArray(),
    ]);
    return NextResponse.json({
      featuredArticleIds: config?.featuredArticleIds || [],
      articles: articles.map(({ _id, ...article }) => ({ id: _id.toString(), ...article })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Homepage settings lookup failed:", error);
    return NextResponse.json({ error: "Unable to load homepage settings." }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Homepage requests must come from this site." }, { status: 403 });
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }
  const parsed = homepageInput.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid homepage settings." }, { status: 400 });

  try {
    const db = await getDb();
    const ids = parsed.data.featuredArticleIds.map((id) => new ObjectId(id));
    const publishedCount = ids.length
      ? await db.collection("articles").countDocuments({ _id: { $in: ids }, status: "published" })
      : 0;
    if (publishedCount !== ids.length) {
      return NextResponse.json({ error: "Every selected homepage story must be published." }, { status: 400 });
    }

    await db.collection<HomepageSettingsRecord>("siteSettings").updateOne(
      { _id: "homepage" },
      { $set: { featuredArticleIds: parsed.data.featuredArticleIds, updatedAt: new Date() } },
      { upsert: true },
    );
    await invalidateNewsroomCache();
    await recordAdminActivity(db, "homepage.updated", "settings", "homepage", `Updated the homepage featured story order (${ids.length} stories).`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Homepage settings update failed:", error);
    return NextResponse.json({ error: "Homepage settings could not be saved." }, { status: 503 });
  }
}
