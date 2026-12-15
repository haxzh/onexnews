import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getPublicArticles, PublicArticleFilterError } from "@/lib/public-articles";
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const requestedPage = Number(params.get("page") || 1);
    const requestedLimit = Number(params.get("limit") || 12);
    const sort = params.get("sort") === "popular" ? "popular" : "recent";
    const filters = {
      q: params.get("q") || undefined,
      category: params.get("category") || undefined,
      author: params.get("author") || undefined,
      tag: params.get("tag") || undefined,
      from: params.get("from") || undefined,
      to: params.get("to") || undefined,
      page: Number.isSafeInteger(requestedPage) ? requestedPage : 1,
      limit: Number.isSafeInteger(requestedLimit) ? requestedLimit : 12,
      sort,
    } as const;
    const db = await getDb();
    const result = await getPublicArticles(db, filters);
    return NextResponse.json(
      { ...result, articles: result.articles.map((article) => ({ ...article, _id: article._id.toString() })) },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    console.error("Public article listing error:", error);
    if (error instanceof PublicArticleFilterError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Unable to load articles." },
      { status: 503 },
    );
  }
}
