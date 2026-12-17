import type { ArticleSummary } from "@/types/article";

export const ARTICLE_CATEGORIES = [
  "Latest News",
  "Education",
  "Business",
  "Real State",
  "Events",
  "Assets",
  "Photo & Gallery",
  "Corporate News",
  "CSR Activity",
] as const;

type CategorizedArticle = Pick<ArticleSummary, "category" | "primaryCategory" | "secondaryCategories">;

export function getArticleCategories(article: CategorizedArticle) {
  const primaryCategory = article.primaryCategory || article.category;
  const secondaryCategories = (article.secondaryCategories || [])
    .filter((category) => typeof category === "string" && category.toLowerCase() !== primaryCategory.toLowerCase());
  return [primaryCategory, ...new Set(secondaryCategories)];
}

export function getVisibleArticleCategories(article: CategorizedArticle) {
  return getArticleCategories(article).slice(0, 3);
}

export function articleHasCategory(article: CategorizedArticle, category: string) {
  return getArticleCategories(article).some((item) => item.toLowerCase() === category.toLowerCase());
}
