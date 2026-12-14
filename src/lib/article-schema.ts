import { z } from "zod";
export const articleInput = z.object({
  title: z.string().trim().min(5).max(160),
  slug: z.string().trim().min(3).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().trim().max(320).default(""),
  content: z.string().min(30).max(100000),
  category: z.string().trim().min(2).max(40),
  coverImage: z.string().url().or(z.literal("")),
  author: z.string().trim().min(2).max(80),
  tags: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
  status: z.enum(["draft", "published"]).default("draft"),
  featured: z.boolean().default(false),
  seoTitle: z.string().max(70).default(""),
  seoDescription: z.string().max(170).default("")
});
export type ArticleInput = z.infer<typeof articleInput>;
