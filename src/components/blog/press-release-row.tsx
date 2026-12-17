import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import { formatArticleDate } from "@/lib/format-article-date";
import { getVisibleArticleCategories } from "@/lib/article-categories";
import { getArticleCoverImageAlt, getOptimizedArticleImageUrl } from "@/lib/article-cover";
import type { ArticleSummary } from "@/types/article";

export default function PressReleaseRow({ article }: { article: ArticleSummary }) {
  const date = article.publishedAt || article.createdAt;
  const formattedDate = formatArticleDate(date);
  const categories = getVisibleArticleCategories(article);
  const coverImageUrl = getOptimizedArticleImageUrl(article.coverImage, 800);
  return (
    <article className="group min-w-0">
      <Link href={"/article/" + article.slug} aria-label={"Read " + article.title} className="relative block aspect-[1.42] overflow-hidden bg-[#e8ebef]">
        {coverImageUrl ? (
          <Image src={coverImageUrl} alt={getArticleCoverImageAlt(article.coverImage, article.title)} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" unoptimized className="object-cover transition duration-500 ease-out group-hover:scale-[1.03]"/>
        ) : (
          <span className="grid h-full place-items-center font-serif text-3xl font-bold tracking-tight text-[#9aabc0]">ONEXNEWS</span>
        )}
        <span title={categories.join(", ")} className="absolute left-3 top-3 max-w-[90%] truncate bg-white px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[.12em] text-[#09234b]">
          {categories[0]}{categories.length > 1 ? ` +${categories.length - 1}` : ""}
        </span>
      </Link>
      <div className="pt-4">
        <div className="flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-[.14em] text-[#687282]">
          <span>{article.author || "ONEXNEWS Desk"}</span><span className="text-[#b7c2d0]">/</span><span>Press release</span>
        </div>
        <Link href={"/article/" + article.slug}>
          <h3 className="mt-2 font-serif text-xl font-bold leading-snug tracking-[-.015em] text-[#111820] transition group-hover:text-[#244b80]">{article.title}</h3>
        </Link>
        {article.excerpt && <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#687282]">{article.excerpt}</p>}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#e4e7eb] pt-3 text-[9px] font-semibold uppercase tracking-[.1em] text-[#687282]">
          {formattedDate && <time className="inline-flex items-center gap-1.5"><CalendarDays size={12}/>{formattedDate}</time>}
          <Link href={"/article/" + article.slug} className="inline-flex items-center gap-1.5 text-[#09234b] transition group-hover:gap-2.5">
            Read story <ArrowUpRight size={13}/>
          </Link>
        </div>
      </div>
    </article>
  );
}
