import type { ObjectId } from "mongodb";
import type { ArticleCoverValue } from "@/lib/article-cover";

export type ArticleSummary = {
  _id: ObjectId;
  slug: string;
  title: string;
  category: string;
  primaryCategory?: string;
  secondaryCategories?: string[];
  categories?: string[];
  author?: string;
  tags?: string[];
  excerpt?: string;
  content?: string;
  coverImage?: ArticleCoverValue;
  featured?: boolean;
  publishedAt?: Date | string;
  createdAt?: Date | string;
  readTimeMinutes?: number;
  views?: number;
};
