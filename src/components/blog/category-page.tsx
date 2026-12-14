import Link from "next/link";
import { ArrowUpRight, Newspaper } from "lucide-react";
import { getDb } from "@/lib/db";
import { withRedisCache } from "@/lib/redis-cache";
import SiteHeader from "@/components/layout/site-header";
import SiteFooter from "@/components/layout/site-footer";
import PressReleaseRow from "@/components/blog/press-release-row";

const topics = [
  ["Latest News", "/news"], ["Education", "/Education"], ["Real Estate", "/Real State"],
  ["Events", "/Events"], ["Assets", "/Assets"], ["Photo & Gallery", "/Photo & Gallery"],
  ["Entertainment", "/entertainment"], ["Health", "/health"], ["Culture", "/culture"],
];

export default async function CategoryPage({ category, title, searchTerm }: { category?: string; title: string; searchTerm?: string }) {
  const normalizedSearch = searchTerm?.trim().slice(0, 80) || "";
  const topicKey = (category || "all").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const searchKey = normalizedSearch ? `:${normalizedSearch.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : "";
  const cacheKey = `pressbox:category:${topicKey}${searchKey}:v1`;
  const articles = await withRedisCache(cacheKey, 90, async () => {
    const db = await getDb();
    const filter: Record<string, unknown> = { status: "published" };
    if (category) filter.category = { $regex: "^" + category + "$", $options: "i" };
    if (normalizedSearch) {
      const safeSearch = normalizedSearch.replace(/[.*+?^${}()|[\\]\\]/g, "\\\\    if (normalizedSearch) {
      const safeSearch = normalizedSearch.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\    if (category) filter.category = { $regex: "^" + category + "$", $options: "i" };
    return db.collection("articles").find(filter).sort({ featured: -1, publishedAt: -1, createdAt: -1 }).limit(40).toArray();");
      (filter as any).$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { excerpt: { $regex: safeSearch, $options: "i" } },
        { content: { $regex: safeSearch, $options: "i" } },
        { tags: { $regex: safeSearch, $options: "i" } },
      ];
    }
    return db.collection");
      (filter as any).$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { excerpt: { $regex: safeSearch, $options: "i" } },
        { content: { $regex: safeSearch, $options: "i" } },
        { tags: { $regex: safeSearch, $options: "i" } },
      ];
    }
    return db.collection("articles").find(filter).sort({ featured: -1, publishedAt: -1, createdAt: -1 }).limit(40).toArray();
  });

  return (
    <main className="min-h-screen bg-white text-[#09234b]">
      <SiteHeader/>
      <section className="bg-[#09234b] text-white">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20">
          <p className="mb-4 text-[10px] font-black uppercase tracking-[.22em] text-white/55">PRESS BOX <span className="mx-2 text-white/30">/</span> Newsroom directory</p>
          <h1 className="font-serif text-5xl font-bold tracking-[-.04em] sm:text-7xl">{title}</h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-white/70">The latest reporting, updates and perspectives from our {title.toLowerCase()} desk.</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-16">
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#dce4ee] pb-5">
            <div><p className="text-[10px] font-black uppercase tracking-[.2em] text-[#71839a]">Latest coverage</p><h2 className="mt-2 font-serif text-3xl font-bold">{normalizedSearch ? `Search results for “${normalizedSearch}”` : `Latest ${title} stories`}</h2></div>
            <span className="text-[11px] text-[#8292a7]">{articles.length} {articles.length === 1 ? "story" : "stories"}</span>
          </div>
          {articles.length === 0 ? (
            <div className="border border-dashed border-[#cbd6e3] bg-[#f7f9fc] px-6 py-12 text-center">
              <Newspaper className="mx-auto text-[#7186a1]" size={28}/>
              <p className="mt-4 font-serif text-xl font-bold">No stories published yet</p>
              <p className="mt-2 text-sm text-[#71839a]">New {title.toLowerCase()} coverage will appear here.</p>
            </div>
          ) : articles.map((article) => <PressReleaseRow key={article._id.toString()} article={article}/>)}
        </section>
        <aside className="h-fit border-t-[3px] border-[#09234b] bg-[#f5f7fa] p-6">
          <h3 className="font-serif text-2xl font-bold">Explore more topics</h3>
          <div className="mt-4 grid gap-1">
            {topics.map(([name, href]) => <Link key={name} href={href} className="flex items-center justify-between border-b border-[#e1e7ef] py-3 text-xs font-semibold text-[#536780] transition hover:text-[#09234b]"><span>{name}</span><ArrowUpRight size={13}/></Link>)}
          </div>
        </aside>
      </div>
      <SiteFooter/>
    </main>
  );
}
