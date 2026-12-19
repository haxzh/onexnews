import Link from "next/link";
import { ArrowUpRight, Globe2 } from "lucide-react";
import SiteHeader from "@/components/Navbar/page";
import SiteFooter from "@/components/layout/site-footer";
import { createPublicMetadata } from "@/lib/seo";

export const metadata = createPublicMetadata({
  title: "Trending news",
  description: "Explore popular stories, newsroom updates and perspectives from ONEXNEWS.",
  path: "/trending",
});

export default function Page() {
  return (
    <main className="min-h-screen bg-[#f7f8fa] text-[#111820]">
      <SiteHeader />
      <section className="bg-[#09234b] text-white">
        <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16">
          <p className="mb-4 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.2em] text-white/60">
            <Globe2 size={14} /> ONEXNEWS / DISCOVER
          </p>
          <h1 className="font-serif text-4xl font-bold tracking-[-.03em] sm:text-6xl">Trending</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-white/70">
            Explore popular stories, newsroom updates and perspectives from ONEXNEWS.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-3xl border-t-2 border-[#111820] bg-white p-7 sm:p-10">
          <p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#687282]">Trending coverage</p>
          <h2 className="mt-3 font-serif text-2xl font-bold text-[#111820]">A clear view of what&apos;s moving.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#687282]">
            Popular stories will appear here as readership grows across the newsroom.
          </p>
          <Link href="/news" className="mt-6 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.14em] text-[#09234b] hover:text-[#526b8b]">
            Browse latest news <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
