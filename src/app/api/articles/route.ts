import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
export const revalidate = 60;
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const category = params.get("category");
    const search = params.get("q");
    const page = Math.max(1, Number(params.get("page") || 1));
    const limit = Math.min(24, Math.max(1, Number(params.get("limit") || 12)));
    const filter: Record<string, unknown> = { status: "published" };
    if (category) filter.category = { $regex: `^${category}$`, $options: "i" };
    if (search) {
      const safe = [...search].map(ch => ".*+?^$()|{}[]\\".includes(ch) ? "\\" + ch : ch).join("");
      filter.$or = [{ title: { $regex: safe, $options: "i" } }, { excerpt: { $regex: safe, $options: "i" } }];
    }
    const db = await getDb();
    const collection = db.collection("articles");
    const [articles, total] = await Promise.all([
      collection.find(filter).sort({ featured: -1, publishedAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      collection.countDocuments(filter)
    ]);
    return NextResponse.json({ articles: articles.map(a => ({ ...a, _id: a._id.toString() })), total, page, pages: Math.ceil(total / limit) }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    console.error("Public article listing error:", error);
    return NextResponse.json({ error: "Unable to load articles." }, { status: 503 });
  }
}
