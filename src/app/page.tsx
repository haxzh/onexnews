import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness, Camera, Clapperboard, GraduationCap, HeartPulse, Landmark, Newspaper, Sparkles, Trophy } from "lucide-react";
import { getDb } from "@/lib/db";
import { withRedisCache } from "@/lib/redis-cache";
import SiteHeader from "@/components/layout/site-header";
import SiteFooter from "@/components/layout/site-footer";
import PressHero from "@/components/screens/home/press-hero";
import PressReleaseRow from "@/components/blog/press-release-row";
import WebsiteJsonLd from "@/components/seo/website-json-ld";

const categories = [
  { name: "Education", href: "/Education", description: "Learning, research and ideas", icon: GraduationCap },
  { name: "Business", href: "/business", description: "Markets, companies and work", icon: BriefcaseBusiness },
  { name: "Real Estate", href: "/Real State", description: "Property and places", icon: Landmark },
  { name: "Events", href: "/Events", description: "People, moments and gatherings", icon: Sparkles },
  { name: "Photo & Gallery", href: "/Photo & Gallery", description: "Stories told in pictures", icon: Camera },
  { name: "Entertainment", href: "/entertainment", description: "Culture and entertainment", icon: Clapperboard },
  { name: "Health", href: "/health", description: "Health and wellbeing", icon: HeartPulse },
  { name: "Sports", href: "/sports", description: "Competition and achievement", icon: Trophy },
];

export const instant = false;

async function getHomepageArticles() {
  return withRedisCache("pressbox:home:published:v1", 60, async () => {
    const db = await getDb();
    return db.collection("articles")
      .find({ status: "published" })
      .sort({ featured: -1, publishedAt: -1, createdAt: -1 })
      .limit(12)
      .toArray();
  });
}

export default async function Home() {
  let articles: any[] = [];
  let databaseReady = true;
  try {
    articles = await getHomepageArticles();
  } catch (error) {
    databaseReady = false;
    console.error("PRESS BOX homepage data unavailable:", error);
  }

  const featured = articles.find((article) => article.featured) || articles[0];
  const featuredId = featured?._id?.toString();
  const latest = articles.filter((article) => article._id?.toString() !== featuredId).slice(0, 7);

  return (
    <main className="min-h-screen bg-white text-[#09234b]">
      <WebsiteJsonLd />
      <SiteHeader />
      <PressHero article={featured} />

      <section className="border-b border-[#dce4ee] bg-[#f5f7fa]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-7 gap-y-3 px-5 py-5 sm:px-8">
          <span className="mr-1 text-[10px] font-black uppercase tracking-[.2em] text-[#09234b]">Explore topics</span>
          {categories.slice(0, 6).map((category) => (
            <Link key={category.name} href={category.href} className="text-[11px] font-semibold text-[#536780] transition hover:text-[#09234b]">
              {category.name}
            </Link>
          ))}
          <Link href="/news" className="ml-auto inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-[.14em] text-[#09234b]">
            All coverage <ArrowUpRight size={13}/>
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-16 lg:py-20">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#dce4ee] pb-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[.22em] text-[#73839a]">From the editorial desk</p>
              <h2 className="mt-2 font-serif text-4xl font-bold tracking-[-.035em] text-[#09234b] sm:text-5xl">Latest coverage</h2>
            </div>
            <Link href="/news" className="mb-1 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[.16em] text-[#09234b] transition hover:text-[#536780]">
              View all stories <ArrowRight size={14}/>
            </Link>
          </div>

          {!databaseReady && (
            <div className="mt-6 border border-[#dce4ee] bg-[#f5f7fa] p-5 text-sm leading-6 text-[#536780]">
              <strong className="text-[#09234b]">The news feed is temporarily unavailable.</strong>
              <br/>Please check the MongoDB Atlas connection settings and try again.
            </div>
          )}

          {latest.length === 0 && databaseReady ? (
            <div className="mt-7 border border-dashed border-[#c7d3e2] bg-[#f7f9fc] px-6 py-14 text-center">
              <Newspaper className="mx-auto text-[#7186a1]" size={30}/>
              <h3 className="mt-4 font-serif text-2xl font-bold text-[#09234b]">The newsroom starts here.</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#687a91]">Published stories will appear here. Your editorial team can add the first story from the newsroom dashboard.</p>
              <Link href="/admin/articles/new" className="mt-6 inline-flex items-center gap-2 bg-[#09234b] px-5 py-3 text-[10px] font-black uppercase tracking-[.15em] text-white transition hover:bg-[#183b68]">
                Create a story <ArrowUpRight size={14}/>
              </Link>
            </div>
          ) : (
            <div className="mt-2">
              {latest.map((article) => <PressReleaseRow key={article._id.toString()} article={article}/>)}
            </div>
          )}
        </div>

        <aside className="space-y-10">
          <section className="border-t-[3px] border-[#09234b] pt-5">
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.2em] text-[#71839a]">
              <BookOpen size={14}/> Browse the newsroom
            </div>
            <h2 className="mt-3 font-serif text-3xl font-bold tracking-[-.03em]">Explore by topic</h2>
            <div className="mt-5 divide-y divide-[#e1e7ef]">
              {categories.map(({ name, href, description, icon: Icon }, index) => (
                <Link key={name} href={href} className="group flex items-center gap-3 py-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center bg-[#f0f4f8] text-[#09234b] transition group-hover:bg-[#09234b] group-hover:text-white"><Icon size={17}/></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold text-[#09234b]">{name}</span>
                    <span className="mt-1 block text-[10px] text-[#8290a2]">{description}</span>
                  </span>
                  <span className="text-[10px] text-[#a0adbd]">0{index + 1}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="bg-[#09234b] p-7 text-white">
            <p className="text-[10px] font-black uppercase tracking-[.2em] text-white/55">PRESS BOX</p>
            <h3 className="mt-4 font-serif text-3xl font-bold leading-tight">The story is always moving.</h3>
            <p className="mt-3 text-sm leading-6 text-white/65">Stay connected to the latest coverage, newsroom updates and stories worth your time.</p>
            <Link href="/news" className="mt-6 inline-flex items-center gap-2 border-b border-white/40 pb-2 text-[10px] font-black uppercase tracking-[.16em] text-white transition hover:border-white">
              Discover more <ArrowUpRight size={14}/>
            </Link>
          </section>
        </aside>
      </section>
      <SiteFooter />
    </main>
  );
}
