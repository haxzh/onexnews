import type { ObjectId } from "mongodb";

export type ArticleSummary = {
  _id: ObjectId;
  slug: string;
  title: string;
  category: string;
  categories?: string[];
  author?: string;
  tags?: string[];
  excerpt?: string;
  content?: string;
  coverImage?: string;
  featured?: boolean;
  publishedAt?: Date | string;
  createdAt?: Date | string;
  views?: number;
};
