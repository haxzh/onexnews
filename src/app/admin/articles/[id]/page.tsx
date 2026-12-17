import ArticleEditor from "@/components/admin/article-editor";
import ArticleRevisionHistory from "@/components/admin/article-revision-history";
import { getDb } from "@/lib/db";
import { ObjectId } from "mongodb";
import { notFound } from "next/navigation";
import { getArticleCoverImageAlt, getArticleCoverImageUrl } from "@/lib/article-cover";
export const instant = false;
export default async function EditArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ published?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!ObjectId.isValid(id)) notFound();
  const db = await getDb();
  const article = await db.collection("articles").findOne({ _id: new ObjectId(id) });
  if (!article) notFound();

  return (
    <>
      <ArticleEditor initial={{
        _id: article._id.toString(),
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt || "",
        content: article.content,
        category: article.primaryCategory || article.category,
        primaryCategory: article.primaryCategory,
        secondaryCategories: article.secondaryCategories || [],
        categories: Array.isArray(article.categories) ? article.categories : undefined,
        coverImage: getArticleCoverImageUrl(article.coverImage),
        coverImageAlt: getArticleCoverImageAlt(article.coverImage),
        coverImageCaption: typeof article.coverImage === "object" && article.coverImage ? article.coverImage.caption || "" : "",
        coverImageCredit: typeof article.coverImage === "object" && article.coverImage ? article.coverImage.credit || "" : "",
        author: article.author,
        tags: article.tags || [],
        status: article.status,
        featured: !!article.featured,
        seoTitle: article.seoTitle || "",
        seoDescription: article.seoDescription || "",
      }} publishedNotice={query.published === "1"} />
      <div className="mx-auto mt-6 max-w-7xl">
        <ArticleRevisionHistory articleId={article._id.toString()} />
      </div>
    </>
  );
}
