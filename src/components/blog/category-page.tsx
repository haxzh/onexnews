import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { Newspaper } from "lucide-react";
import { getDb } from "@/lib/db";
import { withRedisCache } from "@/lib/redis-cache";
import type { ArticleSummary } from "@/types/article";
import SiteHeader from "@/components/Navbar/page";
import SiteFooter from "@/components/layout/site-footer";
import PressReleaseRow from "@/components/blog/press-release-row";
import { createCollectionStructuredData, getCategoryPath, serializeJsonLd } from "@/lib/seo";

const topics = [
  ["Latest News", "/latest-news"],
  ["Education", "/Education"],
  ["Business", "/business"],
  ["Real Estate", "/real-estate"],
  ["Events", "/Events"],
  ["Assets", "/Assets"],
  ["Photo & Gallery", "/photo-gallery"],
  ["Corporate News", "/corporate-news"],
  ["CSR Activity", "/csr-activity"],

];

type CategoryStoriesProps = {
  category?: string;
  title: string;
  normalizedSearch: string;
};

export default function CategoryPage({
  category,
  title,
  searchTerm,
}: {
  category?: string;
  title: string;
  searchTerm?: string;
}) {
  const normalizedSearch = searchTerm?.trim().slice(0, 80) || "";
  const structuredData = category
    ? createCollectionStructuredData(
        title,
        getCategoryPath(category),
        "Newsroom announcements, updates and perspectives from across ONEXNEWS.",
      )
    : null;

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-[#111820]">
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
      )}
      <SiteHeader />
      <section className="bg-[#09234b] text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-5 px-5 py-9 sm:flex-row sm:items-end sm:px-8 sm:py-11">
          <div>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[.2em] text-white/55">
              ONEXNEWS <span className="mx-2 text-white/30">/</span> Press box
            </p>
            <h1 className="font-serif text-4xl font-bold tracking-[-.035em] sm:text-5xl">{title}</h1>
          </div>
          <p className="max-w-sm text-sm leading-6 text-white/70">
            Newsroom announcements, updates and perspectives from across ONEXNEWS.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10 lg:py-11">
        <aside className="h-fit border-t-2 border-[#111820] bg-white px-5 py-5">
          <div className="flex items-center justify-between border-b border-[#e4e7eb] pb-4">
            <h2 className="text-sm font-bold">Refine</h2>
            {(normalizedSearch || category) && (
              <Link href="/news" className="text-[9px] font-bold uppercase tracking-[.12em] text-[#64748b] hover:text-[#09234b]">
                Clear all
              </Link>
            )}
          </div>
          <div className="border-b border-[#e4e7eb] py-5">
            <p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#667085]">Applied filters</p>
            <span className="mt-3 inline-flex items-center gap-2 bg-[#111820] px-2.5 py-1.5 text-[10px] font-semibold text-white">
              {normalizedSearch ? `Search: ${normalizedSearch}` : title}
            </span>
          </div>
          <div className="py-5">
            <h3 className="text-[9px] font-bold uppercase tracking-[.15em] text-[#667085]">Browse sections</h3>
            <nav aria-label="Browse news sections" className="mt-3 grid">
              {topics.map(([name, href]) => {
                const active = name.toLowerCase() === title.toLowerCase();
                return (
                  <Link
                    key={name}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between border-b border-[#eef0f2] py-3 text-xs transition ${
                      active ? "font-bold text-[#09234b]" : "font-medium text-[#667085] hover:text-[#09234b]"
                    }`}
                  >
                    {name}
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-[#09234b]" />}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <section id="news" className="min-w-0">
          <Suspense fallback={<CategoryStoriesFallback title={title} normalizedSearch={normalizedSearch} />}>
            <CategoryStories category={category} title={title} normalizedSearch={normalizedSearch} />
          </Suspense>
        </section>
      </div>
      <SiteFooter />
    </main>
  );
}

async function CategoryStories({ category, title, normalizedSearch }: CategoryStoriesProps) {
  await io();

  const topicKey = (category || "all").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const searchKey = normalizedSearch ? ":" + normalizedSearch.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "";
  const cacheKey = "pressbox:category:" + topicKey + searchKey + ":v1";
  const articles = await withRedisCache(cacheKey, 90, async () => {
    const db = await getDb();
    const filter: Record<string, unknown> = { status: "published" };
    const conditions: Record<string, unknown>[] = [];
    if (category) {
      const categoryMatch = { $regex: "^" + category + "$", $options: "i" };
      conditions.push({
        $or: [
          { primaryCategory: categoryMatch },
          { secondaryCategories: categoryMatch },
          { category: categoryMatch },
        ],
      });
    }
    if (normalizedSearch) {
      const safeSearch = normalizedSearch.replace(/[^a-zA-Z0-9 -]/g, "");
      if (safeSearch) {
        conditions.push({ $or: [
          { title: { $regex: safeSearch, $options: "i" } },
          { excerpt: { $regex: safeSearch, $options: "i" } },
          { content: { $regex: safeSearch, $options: "i" } },
          { tags: { $regex: safeSearch, $options: "i" } },
        ] });
      }
    }
    if (conditions.length) filter.$and = conditions;
    return db.collection<ArticleSummary>("articles").find(filter, {
      projection: {
        _id: 1,
        slug: 1,
        title: 1,
        category: 1,
        primaryCategory: 1,
        secondaryCategories: 1,
        author: 1,
        tags: 1,
        excerpt: 1,
        coverImage: 1,
        featured: 1,
        publishedAt: 1,
        createdAt: 1,
      },
    }).sort({ featured: -1, publishedAt: -1, createdAt: -1 }).limit(40).toArray();
  });

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#dfe3e8] pb-4">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#687282]">Latest coverage</p>
          <h2 className="mt-2 font-serif text-2xl font-bold tracking-[-.02em] sm:text-3xl">
            {normalizedSearch ? `Search results for “${normalizedSearch}”` : `${title} stories`}
          </h2>
        </div>
        <span className="text-[11px] text-[#687282]">
          {articles.length} {articles.length === 1 ? "result" : "results"}
        </span>
      </div>

      {articles.length === 0 ? (
        <div className="border border-dashed border-[#cbd2db] bg-white px-6 py-14 text-center">
          <Newspaper className="mx-auto text-[#7186a1]" size={28} />
          <p className="mt-4 font-serif text-xl font-bold">No stories found</p>
          <p className="mt-2 text-sm text-[#71839a]">
            {normalizedSearch ? "Try another search term." : `New ${title.toLowerCase()} coverage will appear here.`}
          </p>
        </div>
      ) : (
        <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
          {articles.map((article) => <PressReleaseRow key={article._id.toString()} article={article} />)}
        </div>
      )}
    </>
  );
}

function CategoryStoriesFallback({ title, normalizedSearch }: CategoryStoriesProps) {
  return (
    <div aria-label="Loading stories" role="status">
      <div className="mb-5 border-b border-[#dfe3e8] pb-4">
        <p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#687282]">Latest coverage</p>
        <h2 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
          {normalizedSearch ? `Search results for “${normalizedSearch}”` : `${title} stories`}
        </h2>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((item) => (
          <div key={item} className="space-y-3">
            <div className="aspect-[1.42] animate-pulse bg-[#e8ebef]" />
            <div className="h-5 w-4/5 animate-pulse bg-[#e8ebef]" />
            <div className="h-3 w-2/5 animate-pulse bg-[#e8ebef]" />
          </div>
        ))}
      </div>
    </div>
  );
}
