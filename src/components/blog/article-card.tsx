import Link from "next/link";
import Image from "next/image";
import { Clock3 } from "lucide-react";
import { formatArticleDate } from "@/lib/format-article-date";
import { getArticleCoverImageAlt, getOptimizedArticleImageUrl } from "@/lib/article-cover";
import type { ArticleSummary } from "@/types/article";

type ArticleCardProps = {
  article: ArticleSummary;
  variant?: "standard" | "compact";
};

export default function ArticleCard({ article, variant = "standard" }: ArticleCardProps) {
  const coverImageUrl = getOptimizedArticleImageUrl(article.coverImage, 800);

  return (
    <article className="group overflow-hidden rounded-2xl border border-[#e1e8f1] bg-white">
      <Link
        href={`/article/${article.slug}`}
        className={`relative block overflow-hidden bg-[#EAF0F8] ${variant === "compact" ? "aspect-[16/10]" : "aspect-[4/3]"}`}
      >
        {coverImageUrl && (
          <Image
            src={coverImageUrl}
            alt={getArticleCoverImageAlt(article.coverImage, article.title)}
            fill
            sizes={variant === "compact" ? "(max-width: 640px) 100vw, 40vw" : "(max-width: 640px) 100vw, 33vw"}
            unoptimized
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        )}
      </Link>
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#EAF0F8] px-2.5 py-1 text-[9px] font-black tracking-[.12em] text-[#244B80]">
            {article.primaryCategory || article.category}
          </span>
          <span className="text-[10px] text-[#8293aa]">{formatArticleDate(article.publishedAt || article.createdAt)}</span>
        </div>
        <Link href={`/article/${article.slug}`}>
          <h3 className="font-serif text-xl font-bold leading-snug tracking-tight text-[#102A56] group-hover:text-[#3970B8]">
            {article.title}
          </h3>
        </Link>
        {article.excerpt && <p className="mt-3 line-clamp-3 text-xs leading-6 text-[#64748b]">{article.excerpt}</p>}
        <div className="mt-4 flex items-center justify-between text-[10px] text-[#8293aa]">
          <span>{article.author}</span>
          <span className="flex items-center gap-1"><Clock3 size={12} /> Story</span>
        </div>
      </div>
    </article>
  );
}
