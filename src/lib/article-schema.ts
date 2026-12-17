import { z } from "zod";
import { generateArticleExcerpt } from "@/lib/article-excerpt";
import { getArticleContentText } from "@/lib/article-rich-content";
import { ARTICLE_CATEGORIES } from "@/lib/article-categories";

const maxSecondaryCategories = ARTICLE_CATEGORIES.length - 1;

const coverImageObject = z.object({
  url: z.string().url(),
  alt: z.string().trim().max(300),
  caption: z.string().trim().max(240).optional(),
  credit: z.string().trim().max(120).optional(),
}).strict();

const articleInputObject = z.object({
  title: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(3).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().trim().max(200).default(""),
  content: z.string().min(30).max(100000).refine(
    (content) => getArticleContentText(content).trim().length >= 30,
    "Article content must include at least 30 characters.",
  ),
  category: z.string().trim().min(2).max(40),
  primaryCategory: z.string().trim().min(2).max(40).optional(),
  secondaryCategories: z.array(z.string().trim().min(2).max(40)).max(maxSecondaryCategories).optional(),
  categories: z.array(z.string().trim().min(2).max(40)).min(1).max(ARTICLE_CATEGORIES.length).optional(),
  coverImage: z.union([coverImageObject, z.string().url(), z.literal("")]).nullable().optional().default(""),
  coverImageAlt: z.string().trim().max(300).optional(),
  coverImageCaption: z.string().trim().max(240).optional(),
  coverImageCredit: z.string().trim().max(120).optional(),
  author: z.string().trim().min(2).max(80),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
  status: z.enum(["draft", "scheduled", "published"]).default("draft"),
  scheduledAt: z.string().datetime().optional(),
  featured: z.boolean().default(false),
  seoTitle: z.string().max(70).default(""),
  seoDescription: z.string().max(170).default(""),
});

export const articleInput = z.preprocess((input) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const article = input as Record<string, unknown>;
  if (typeof article.excerpt === "string" && article.excerpt.trim()) return input;
  if (typeof article.content !== "string") return input;
  return { ...article, excerpt: generateArticleExcerpt(article.content) };
}, articleInputObject).superRefine((article, context) => {
  if (article.status === "scheduled") {
    if (!article.scheduledAt) {
      context.addIssue({ code: "custom", path: ["scheduledAt"], message: "Choose a publication date and time." });
    } else if (new Date(article.scheduledAt).getTime() <= Date.now()) {
      context.addIssue({ code: "custom", path: ["scheduledAt"], message: "Scheduled publication must be in the future." });
    }
  }

  if (article.status !== "draft") {
    if (article.title.length < 12) {
      context.addIssue({ code: "custom", path: ["title"], message: "Published headlines must be at least 12 characters." });
    }
    if (article.excerpt.length < 40) {
      context.addIssue({ code: "custom", path: ["excerpt"], message: "Add a 40–200 character summary before publishing." });
    }
    if (getArticleContentText(article.content).trim().length < 200) {
      context.addIssue({ code: "custom", path: ["content"], message: "Published stories must contain at least 200 characters." });
    }
    const coverUrl = typeof article.coverImage === "string" ? article.coverImage : article.coverImage?.url || "";
    const coverAlt = typeof article.coverImage === "object" && article.coverImage
      ? article.coverImage.alt
      : article.coverImageAlt || "";
    if (!coverUrl) {
      context.addIssue({ code: "custom", path: ["coverImage"], message: "Add a cover image before publishing." });
    }
    if (coverAlt.trim().length < 5) {
      context.addIssue({ code: "custom", path: ["coverImageAlt"], message: "Add meaningful alt text for the cover image before publishing." });
    }
    if (!article.primaryCategory && !article.category) {
      context.addIssue({ code: "custom", path: ["primaryCategory"], message: "Choose a primary category before publishing." });
    }
  }

  const primaryCategory = article.primaryCategory || article.category;
  const secondaryCategories = article.secondaryCategories
    || (article.categories || []).filter((category) => category.toLowerCase() !== primaryCategory.toLowerCase());
  if (secondaryCategories.some((category) => category.toLowerCase() === primaryCategory.toLowerCase())) {
    context.addIssue({ code: "custom", path: ["secondaryCategories"], message: "The primary category cannot also be a secondary category." });
  }
  if (new Set(secondaryCategories.map((category) => category.toLowerCase())).size !== secondaryCategories.length) {
    context.addIssue({ code: "custom", path: ["secondaryCategories"], message: "Choose each secondary category only once." });
  }
}).transform((article) => {
  const primaryCategory = article.primaryCategory || article.category;
  const secondaryCategories = (article.secondaryCategories
    || (article.categories || []).filter((category) => category.toLowerCase() !== primaryCategory.toLowerCase()))
    .filter((category) => category.toLowerCase() !== primaryCategory.toLowerCase());
  const { coverImageAlt, coverImageCaption, coverImageCredit, ...fields } = article;
  const coverImage = typeof article.coverImage === "string"
    ? article.coverImage
      ? {
          url: article.coverImage,
          alt: coverImageAlt || "",
          ...(coverImageCaption ? { caption: coverImageCaption } : {}),
          ...(coverImageCredit ? { credit: coverImageCredit } : {}),
        }
      : null
    : article.coverImage || null;

  return {
    ...fields,
    category: primaryCategory,
    primaryCategory,
    secondaryCategories,
    categories: article.categories || [primaryCategory, ...secondaryCategories],
    coverImage,
  };
});

export type ArticleInput = z.infer<typeof articleInput>;
