import { getDb } from "@/lib/db";
import { getArticleCategories } from "@/lib/article-categories";
import { getAbsoluteUrl, getSiteUrl } from "@/lib/seo";

type FeedArticle = {
  slug: string;
  title: string;
  excerpt?: string;
  author?: string;
  category: string;
  primaryCategory?: string;
  secondaryCategories?: string[];
  publishedAt?: Date | string;
  createdAt?: Date | string;
};

function escapeXml(value: string) {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function articleDate(value: Date | string | undefined) {
  if (!value) return new Date(0).toUTCString();
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(0).toUTCString() : date.toUTCString();
}

export async function GET() {
  try {
    const siteUrl = getSiteUrl();
    const db = await getDb();
    const articles = await db.collection<FeedArticle>("articles")
      .find({ status: "published" }, {
        projection: {
          slug: 1,
          title: 1,
          excerpt: 1,
          author: 1,
          category: 1,
          primaryCategory: 1,
          secondaryCategories: 1,
          publishedAt: 1,
          createdAt: 1,
        },
      })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(50)
      .toArray();
    const items = articles.map((article) => {
      const link = getAbsoluteUrl(`/article/${encodeURIComponent(article.slug)}`);
      const description = article.excerpt || article.title;
      return [
        "<item>",
        `<title>${escapeXml(article.title)}</title>`,
        `<link>${escapeXml(link)}</link>`,
        `<guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `<pubDate>${escapeXml(articleDate(article.publishedAt || article.createdAt))}</pubDate>`,
        ...getArticleCategories(article).map((category) => `<category>${escapeXml(category)}</category>`),
        `<dc:creator>${escapeXml(article.author || "ONEXNEWS Desk")}</dc:creator>`,
        `<description>${escapeXml(description)}</description>`,
        "</item>",
      ].join("");
    }).join("");
    const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>ONEXNEWS</title><link>${escapeXml(siteUrl)}</link><description>Independent perspective. Clear reporting.</description><language>en</language>${items}</channel></rss>`;

    return new Response(xml, {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900",
      },
    });
  } catch (error) {
    console.error("RSS feed generation failed:", error);
    return Response.json({ error: "The RSS feed is temporarily unavailable." }, { status: 503 });
  }
}
