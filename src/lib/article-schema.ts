import { z } from "zod";
import { getArticleContentText } from "@/lib/article-rich-content";

export const articleInput = z.object({
  title: z.string().trim().min(5).max(160),
  slug: z.string().trim().min(3).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().trim().max(320).default(""),
  content: z.string().min(30).max(100000).refine(
    (content) => getArticleContentText(content).trim().length >= 30,
    "Article content must include at least 30 characters.",
  ),
  category: z.string().trim().min(2).max(40),
  categories: z.array(z.string().trim().min(2).max(40)).min(1).max(8).optional(),
  coverImage: z.string().url().or(z.literal("")),
  author: z.string().trim().min(2).max(80),
  tags: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
  status: z.enum(["draft", "scheduled", "published"]).default("draft"),
  scheduledAt: z.string().datetime().optional(),
  featured: z.boolean().default(false),
  seoTitle: z.string().max(70).default(""),
  seoDescription: z.string().max(170).default(""),
}).superRefine((article, context) => {
  if (article.status === "scheduled") {
    if (!article.scheduledAt) {
      context.addIssue({ code: "custom", path: ["scheduledAt"], message: "Choose a publication date and time." });
      return;
    }
    if (new Date(article.scheduledAt).getTime() <= Date.now()) {
      context.addIssue({ code: "custom", path: ["scheduledAt"], message: "Scheduled publication must be in the future." });
    }
  }
}).transform((article) => {
  const categories = Array.from(new Set(article.categories || [article.category]));
  return { ...article, category: categories[0], categories };
});
export type ArticleInput = z.infer<typeof articleInput>;
