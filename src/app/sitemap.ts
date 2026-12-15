import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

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
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://onexnews.com";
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
    "/Education",
    "/business",
    "/Real%20State",
    "/Events",
    "/Assets",
    "/photo-gallery",
    "/corporate-news",
    "/csr-activity",
    "/trending",
  ];
  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: new URL(route, siteUrl).toString(),
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.7,
  }));
  const authors = new Set(articles.map((article) => article.author?.trim()).filter((author): author is string => Boolean(author)));
  const tags = new Set(articles.flatMap((article) => article.tags || []).map((tag) => tag.trim()).filter(Boolean));

  entries.push(
    ...articles.map((article) => ({
      url: new URL(`/article/${encodeURIComponent(article.slug)}`, siteUrl).toString(),
      lastModified: validDate(article.updatedAt || article.publishedAt || article.createdAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...[...authors].map((author) => ({
      url: new URL(`/author/${encodeURIComponent(author)}`, siteUrl).toString(),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...[...tags].map((tag) => ({
      url: new URL(`/tag/${encodeURIComponent(tag)}`, siteUrl).toString(),
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
  );
  return entries.slice(0, 50000);
}
