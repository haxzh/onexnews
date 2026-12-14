import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays } from "lucide-react";

export default function PressReleaseRow({ article }: { article: any }) {
  const date = article.publishedAt || article.createdAt;
  return (
    <article className="group grid gap-5 border-b border-[#e1e7ef] py-7 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-7">
      <Link href={"/article/" + article.slug} aria-label={"Read " + article.title} className="relative block aspect-[16/10] overflow-hidden bg-[#edf2f7]">
        {article.coverImage ? (
          <Image src={article.coverImage} alt={article.title} fill sizes="(max-width: 640px) 100vw, 220px" className="object-cover transition duration-700 ease-out group-hover:scale-[1.04]"/>
        ) : (
          <span className="grid h-full place-items-center font-serif text-3xl font-bold tracking-tight text-[#9aabc0]">PRESS BOX</span>
        )}
      </Link>
      <div className="flex min-w-0 flex-col justify-center">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[9px] font-black uppercase tracking-[.19em] text-[#687c96]">
          <span>{article.category}</span><span className="text-[#b7c2d0]">/</span><span>PRESS BOX</span>
        </div>
        <Link href={"/article/" + article.slug}>
          <h3 className="font-serif text-[22px] font-bold leading-[1.2] tracking-[-.02em] text-[#09234b] transition group-hover:text-[#526b8b] sm:text-[26px]">{article.title}</h3>
        </Link>
        {article.excerpt && <p className="mt-3 line-clamp-2 text-[13px] leading-6 text-[#68798e]">{article.excerpt}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-4 text-[10px] text-[#8290a2]">
          <span className="font-bold text-[#405875]">{article.author || "Editorial Desk"}</span>
          {date && <span className="inline-flex items-center gap-1.5"><CalendarDays size={12}/>{new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>}
          <Link href={"/article/" + article.slug} className="ml-auto inline-flex items-center gap-1.5 font-black uppercase tracking-[.14em] text-[#09234b] transition group-hover:gap-2.5">
            Read story <ArrowUpRight size={13}/>
          </Link>
        </div>
      </div>
    </article>
  );
}
