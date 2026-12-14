import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
type Context = { params: Promise<{ slug: string }> };
export async function GET(_request: Request, context: Context) {
  try {
    const { slug } = await context.params;
    const db = await getDb();
    const article = await db.collection("articles").findOne({ slug, status: "published" });
    if (!article) return NextResponse.json({ error: "Article not found." }, { status: 404 });
    return NextResponse.json(
      { article: { ...article, _id: article._id.toString(), views: article.views || 0 } },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    console.error("Public article error:", error);
    return NextResponse.json({ error: "Unable to load article." }, { status: 503 });
  }
}
