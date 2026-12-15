import type { Filter } from "mongodb";
import type { Db } from "mongodb";
import type { ArticleSummary } from "@/types/article";

export type PublicArticleFilters = {
  q?: string;
  category?: string;
  author?: string;
  tag?: string;
  from?: string;
  to?: string;
  sort?: "recent" | "popular";
  page?: number;
  limit?: number;
};

export class PublicArticleFilterError extends Error {}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseDate(value: string | undefined, field: string) {
  if (!value) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new PublicArticleFilterError(`${field} must use YYYY-MM-DD format.`);
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new PublicArticleFilterError(`${field} is not a valid date.`);
  }
  return date;
}

export async function getPublicArticles(db: Db, filters: PublicArticleFilters) {
  const page = Number.isSafeInteger(filters.page) && (filters.page || 0) > 0 ? filters.page! : 1;
  const limit = Number.isSafeInteger(filters.limit) ? Math.min(24, Math.max(1, filters.limit || 12)) : 12;
  const filter: Filter<ArticleSummary> = { status: "published" };

  const category = filters.category?.trim();
  const author = filters.author?.trim();
  const tag = filters.tag?.trim();
  if (category && category.length > 80) throw new PublicArticleFilterError("Category is too long.");
  if (author && author.length > 80) throw new PublicArticleFilterError("Author is too long.");
  if (tag && tag.length > 80) throw new PublicArticleFilterError("Tag is too long.");
  if (category) {
    const categoryMatch = { $regex: `^${escapeRegex(category)}$`, $options: "i" };
    filter.$and = [{
      $or: [
        { primaryCategory: categoryMatch },
        { secondaryCategories: categoryMatch },
        { category: categoryMatch },
      ],
    }];
  }
  if (author) filter.author = { $regex: `^${escapeRegex(author)}$`, $options: "i" };
  if (tag) filter.tags = { $regex: `^${escapeRegex(tag)}$`, $options: "i" };

  const search = filters.q?.trim().slice(0, 80);
  if (search) {
    const term = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ title: term }, { excerpt: term }, { tags: term }];
  }

  const from = parseDate(filters.from, "Start date");
  const to = parseDate(filters.to, "End date");
  if (from && to && from > to) throw new PublicArticleFilterError("Start date must not be after end date.");
  if (from || to) {
    const dateFilter: { $gte?: Date; $lt?: Date } = {};
    if (from) dateFilter.$gte = from;
    if (to) {
      const exclusiveEnd = new Date(to);
      exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
      dateFilter.$lt = exclusiveEnd;
    }
    filter.publishedAt = dateFilter;
  }

  const sort: Record<string, 1 | -1> = filters.sort === "popular"
    ? { views: -1 as const, publishedAt: -1 as const, createdAt: -1 as const }
    : { publishedAt: -1 as const, createdAt: -1 as const };
  const collection = db.collection<ArticleSummary>("articles");
  const projection = {
    _id: 1,
    slug: 1,
    title: 1,
    category: 1,
    primaryCategory: 1,
    secondaryCategories: 1,
    author: 1,
    tags: 1,
    excerpt: 1,
    coverImage: 1,
    featured: 1,
    readTimeMinutes: 1,
    publishedAt: 1,
    createdAt: 1,
  };
  const [articles, total] = await Promise.all([
    collection.find(filter, { projection }).sort(sort).skip((page - 1) * limit).limit(limit).toArray(),
    collection.countDocuments(filter),
  ]);
  return { articles, total, page, pages: Math.ceil(total / limit) };
}
