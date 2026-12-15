import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { getArticleCoverImageAlt, getOptimizedArticleImageUrl } from "@/lib/article-cover";
import type { ArticleSummary } from "@/types/article";

export default function FeaturedStory({ article }: { article: ArticleSummary }) {
  const coverImageUrl = getOptimizedArticleImageUrl(article.coverImage, 1600);

  return (
    <article className="group relative min-h-[470px] overflow-hidden rounded-[28px] bg-[#102A56] sm:min-h-[560px]">
      {coverImageUrl && (
        <Image
          src={coverImageUrl}
          alt={getArticleCoverImageAlt(article.coverImage)}
          fill
          sizes="(max-width: 640px) 100vw, 80vw"
          unoptimized
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#081a36] via-[#102A56]/55 to-[#102A56]/10" />
      <span className="absolute left-6 top-6 rounded-full border border-white/25 bg-[#102A56]/45 px-4 py-2 text-[10px] font-bold uppercase tracking-[.18em] text-white backdrop-blur">
        Editor&apos;s spotlight
      </span>
      <div className="absolute inset-x-0 bottom-0 p-7 sm:p-10">
        <p className="mb-4 text-[10px] font-black uppercase tracking-[.2em] text-[#b9d6ff]">
          {article.primaryCategory || article.category} <span className="mx-2 text-white/40">/</span> Featured story
        </p>
        <h1 className="max-w-3xl font-serif text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl">
          {article.title}
        </h1>
        <p className="mt-5 max-w-xl text-sm leading-7 text-white/80 sm:text-base">{article.excerpt}</p>
        <Link
          href={`/article/${article.slug}`}
          className="mt-7 inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-xs font-black text-[#102A56] hover:bg-[#dce7f5]"
        >
          Read the story <ArrowUpRight size={15} />
        </Link>
      </div>
    </article>
  );
}
