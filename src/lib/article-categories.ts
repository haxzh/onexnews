import type { ArticleSummary } from "@/types/article";

type CategorizedArticle = Pick<ArticleSummary, "category" | "primaryCategory" | "secondaryCategories">;

export function getArticleCategories(article: CategorizedArticle) {
  const primaryCategory = article.primaryCategory || article.category;
  const secondaryCategories = (article.secondaryCategories || [])
    .filter((category) => typeof category === "string" && category.toLowerCase() !== primaryCategory.toLowerCase())
    .slice(0, 2);
  return [primaryCategory, ...new Set(secondaryCategories)];
}

export function articleHasCategory(article: CategorizedArticle, category: string) {
  return getArticleCategories(article).some((item) => item.toLowerCase() === category.toLowerCase());
}
