import Link from "next/link";
import { ArrowUpRight, CalendarDays, MoveUpRight } from "lucide-react";

export default function PressHero({ article }: { article: any }) {
  const storyUrl = article ? "/article/" + article.slug : "/news";
  const date = article?.publishedAt || article?.createdAt;

  return (
    <section className="relative isolate min-h-[520px] overflow-hidden bg-[#071b38] sm:min-h-[650px]">
      {article?.coverImage && (
        <img
          src={article.coverImage}
          alt={article.title || "Featured newsroom story"}
          fetchPriority="high"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#06162e]/95 via-[#09234b]/75 to-[#09234b]/20"/>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#06162e]/70 via-transparent to-[#06162e]/15"/>
      <div className="mx-auto flex min-h-[520px] max-w-[1440px] items-end px-5 pb-14 pt-24 sm:min-h-[650px] sm:px-8 sm:pb-20 lg:px-10">
        <div className="max-w-4xl text-white">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <span className="border border-white/40 bg-white/10 px-3 py-2 text-[9px] font-black uppercase tracking-[.22em] backdrop-blur">
              {article?.category || "The latest from the newsroom"}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[.2em] text-white/65">Featured story</span>
          </div>
          <h1 className="max-w-4xl font-serif text-[clamp(2.7rem,7vw,6.4rem)] font-bold leading-[.99] tracking-[-.045em]">
            {article?.title || "A clearer view of the stories shaping our world."}
          </h1>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-white/75 sm:text-base sm:leading-8">
            {article?.excerpt || "Discover the latest news, perspectives and stories from across the topics that matter."}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href={storyUrl} className="inline-flex items-center gap-3 bg-white px-6 py-4 text-[10px] font-black uppercase tracking-[.17em] text-[#09234b] transition hover:bg-[#e4ebf4]">
              Read the story <ArrowUpRight size={15}/>
            </Link>
            {date && (
              <span className="inline-flex items-center gap-2 text-[10px] font-semibold text-white/65">
                <CalendarDays size={13}/>{new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="absolute right-8 top-9 hidden items-center gap-2 text-[9px] font-black uppercase tracking-[.24em] text-white/60 lg:flex">
        PRESS BOX <MoveUpRight size={13}/>
      </div>
    </section>
  );
}
