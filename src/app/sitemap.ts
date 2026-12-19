import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { getAbsoluteUrl } from "@/lib/seo";

type SitemapArticle = {
  slug: string;
  author?: string;
  tags?: string[];
  updatedAt?: Date | string;
  publishedAt?: Date | string;
  createdAt?: Date | string;
};

function validDate(value: Date | string | undefined) {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await getDb();
  const articles = await db.collection<SitemapArticle>("articles")
    .find({ status: "published" }, { projection: { slug: 1, author: 1, tags: 1, updatedAt: 1, publishedAt: 1, createdAt: 1 } })
    .sort({ publishedAt: -1 })
    .limit(50000)
    .toArray();
  const staticRoutes = [
    "",
    "/news",
    "/latest-news",
    "/about",
    "/contact",
    "/editorial-policy",
    "/privacy-policy",
    "/terms",
    "/trending",
    "/Education",
    "/business",
    "/real-estate",
    "/Events",
    "/Assets",
    "/photo-gallery",
    "/corporate-news",
    "/csr-activity",
  ];
  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: getAbsoluteUrl(route),
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.7,
  }));
  const authors = new Set(articles.map((article) => article.author?.trim()).filter((author): author is string => Boolean(author)));
  const tags = new Set(articles.flatMap((article) => article.tags || []).map((tag) => tag.trim()).filter(Boolean));

  entries.push(
    ...articles.map((article) => ({
      url: getAbsoluteUrl(`/article/${encodeURIComponent(article.slug)}`),
      lastModified: getSitemapArticleDate(article),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...[...authors].map((author) => ({
      url: getAbsoluteUrl(`/author/${encodeURIComponent(author)}`),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...[...tags].map((tag) => ({
      url: getAbsoluteUrl(`/tag/${encodeURIComponent(tag)}`),
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
  );
  return entries.slice(0, 50000);
}

function getSitemapArticleDate(article: SitemapArticle) {
  const publishedAt = validDate(article.publishedAt);
  const updatedAt = validDate(article.updatedAt);
  return updatedAt && (!publishedAt || updatedAt > publishedAt)
    ? updatedAt
    : publishedAt || validDate(article.createdAt);
}
