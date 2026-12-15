import type { ArticleSummary } from "@/types/article";

type CategorizedArticle = Pick<ArticleSummary, "category" | "categories">;

export function getArticleCategories(article: CategorizedArticle) {
  return article.categories?.length ? article.categories : [article.category];
}

export function articleHasCategory(article: CategorizedArticle, category: string) {
  return getArticleCategories(article).some((item) => item.toLowerCase() === category.toLowerCase());
}
