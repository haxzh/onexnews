import { Suspense } from "react";
import { io } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  BookOpen,
  BriefcaseBusiness,
  Camera,
  GraduationCap,
  Landmark,
  Newspaper,
  Sparkles,
  HandHeart,
} from "lucide-react";
import type { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { withRedisCache } from "@/lib/redis-cache";
import { articleHasCategory } from "@/lib/article-categories";
import { getArticleCoverImageAlt, getArticleCoverImageUrl, getOptimizedArticleImageUrl } from "@/lib/article-cover";
import { calculateArticleReadTime } from "@/lib/article-excerpt";
import type { ArticleSummary } from "@/types/article";
import SiteHeader from "@/components/Navbar/page";
import SiteFooter from "@/components/layout/site-footer";
import PressHero from "@/components/screens/home/press-hero";
import PressReleaseRow from "@/components/blog/press-release-row";
import NewsletterSection from "@/components/screens/home/newsletter-section";
import WebsiteJsonLd from "@/components/seo/website-json-ld";
import { createPublicMetadata } from "@/lib/seo";

const homepageMetadata = createPublicMetadata({
  title: "Press Box",
  description: "Independent news reporting, analysis and stories from ONEXNEWS.",
  path: "/",
});

export const metadata = {
  ...homepageMetadata,
  title: { absolute: "ONEXNEWS | Press Box" },
};

const categories = [
  { name: "Education", href: "/Education", description: "Learning, research and ideas", icon: GraduationCap },
  { name: "Business", href: "/business", description: "Markets, companies and work", icon: BriefcaseBusiness },
  { name: "Real Estate", href: "/real-estate", description: "Property and places", icon: Landmark },
  { name: "Events", href: "/Events", description: "People, moments and gatherings", icon: Sparkles },
  { name: "Assets", href: "/Assets", description: "Company resources and announcements", icon: Newspaper },
  { name: "Photo & Gallery", href: "/photo-gallery", description: "Stories told in pictures", icon: Camera },
  { name: "Corporate News", href: "/corporate-news", description: "Company updates and announcements", icon: Building2 },
  { name: "CSR Activity", href: "/csr-activity", description: "Community and social impact", icon: HandHeart },
];

export const instant = false;

type DailyViews = { _id: ObjectId; views: number };
type TrendingStory = { article: ArticleSummary; views: number };
type HomepageSettings = { _id: string; featuredArticleIds?: string[] };
type NewsletterSettings = { _id: string; newsletterEnabled?: boolean; newsletterIntro?: string };
type HomepageData = {
  articles: ArticleSummary[];
  trending: TrendingStory[];
  homepageSettings: HomepageSettings;
  newsletterSettings: NewsletterSettings;
};

const homepageArticleProjection = {
  _id: 1,
  slug: 1,
  title: 1,
  category: 1,
  primaryCategory: 1,
  secondaryCategories: 1,
  author: 1,
  excerpt: 1,
  coverImage: 1,
  featured: 1,
  publishedAt: 1,
  createdAt: 1,
  readTimeMinutes: 1,
};

async function getHomepageData(): Promise<HomepageData> {
  return withRedisCache("pressbox:home:published:v2", 60, async () => {
    const db = await getDb();
    const articlesCollection = db.collection<ArticleSummary>("articles");
    const from = new Date();
    from.setUTCDate(from.getUTCDate() - 6);
    const fromDate = from.toISOString().slice(0, 10);
    const [articles, dailyViews, homepageSettings, newsletterSettings] = await Promise.all([
      articlesCollection.find(
        { status: "published" },
        { projection: homepageArticleProjection },
      )
        .sort({ featured: -1, publishedAt: -1, createdAt: -1 })
        .limit(100)
        .toArray(),
      db.collection("dailyStats").aggregate<DailyViews>([
        { $match: { date: { $gte: fromDate } } },
        { $group: { _id: "$articleId", views: { $sum: "$views" } } },
        { $sort: { views: -1 } },
        { $limit: 6 },
      ]).toArray(),
      db.collection<HomepageSettings>("siteSettings").findOne({ _id: "homepage" }),
      db.collection<NewsletterSettings>("siteSettings").findOne({ _id: "newsroom" }),
    ]);

    const trendingArticles = dailyViews.length
      ? await articlesCollection.find(
          {
            status: "published",
            _id: { $in: dailyViews.map(({ _id }) => _id) },
          },
          { projection: homepageArticleProjection },
        ).toArray()
      : [];
    const articlesById = new Map(trendingArticles.map((article) => [article._id.toString(), article]));
    const trending = dailyViews.flatMap(({ _id, views }) => {
      const article = articlesById.get(_id.toString());
      return article ? [{ article, views }] : [];
    });

    const articleById = new Map(articles.map((article) => [article._id.toString(), article]));
    const selectedHeroArticles = (homepageSettings?.featuredArticleIds || [])
      .map((id) => articleById.get(id))
      .filter((article): article is ArticleSummary => article !== undefined);
    const heroArticles = (selectedHeroArticles.length
      ? selectedHeroArticles
      : articles.filter((article) => article.featured).length
        ? articles.filter((article) => article.featured)
        : articles).slice(0, 7);
    const missingReadTimeIds = heroArticles
      .filter((article) => !article.readTimeMinutes)
      .map((article) => article._id);
    if (missingReadTimeIds.length) {
      const legacyContent = await articlesCollection.find(
        { _id: { $in: missingReadTimeIds } },
        { projection: { _id: 1, content: 1 } },
      ).toArray();
      const readTimeById = new Map(legacyContent.map((article) => [
        article._id.toString(),
        calculateArticleReadTime(article.content || ""),
      ]));
      for (const article of heroArticles) {
        const readTimeMinutes = readTimeById.get(article._id.toString());
        if (readTimeMinutes) article.readTimeMinutes = readTimeMinutes;
      }
    }

    return {
      articles,
      trending,
      homepageSettings: homepageSettings || { _id: "homepage" },
      newsletterSettings: newsletterSettings || { _id: "newsroom" },
    };
  });
}

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-[#09234b]">
      <WebsiteJsonLd />
      <SiteHeader />
      <Suspense fallback={<HomeContentFallback />}>
        <HomeContent />
      </Suspense>
      <SiteFooter />
    </main>
  );
}

async function HomeContent() {
  await io();

  let data: HomepageData = {
    articles: [],
    trending: [],
    homepageSettings: { _id: "homepage" },
    newsletterSettings: { _id: "newsroom" },
  };
  let databaseReady = true;
  try {
    data = await getHomepageData();
  } catch (error) {
    databaseReady = false;
    console.error("ONEXNEWS homepage data unavailable:", error);
  }

  const { articles, trending, homepageSettings, newsletterSettings } = data;
  const articlesById = new Map(articles.map((article) => [article._id.toString(), article]));
  const selectedStories = (homepageSettings.featuredArticleIds || [])
    .map((id) => articlesById.get(id))
    .filter((article): article is ArticleSummary => article !== undefined);
  const featureCandidates = selectedStories.length
    ? selectedStories
    : articles.filter((article) => article.featured);
  const featured = featureCandidates[0] || articles[0];
  const featuredId = featured?._id?.toString();
  const heroArticles = (selectedStories.length ? selectedStories : articles).slice(0, 7).map((article) => ({
    slug: article.slug,
    title: article.title,
    category: article.category,
    author: article.author,
    readTimeMinutes: article.readTimeMinutes || calculateArticleReadTime(article.content || ""),
    excerpt: article.excerpt,
    coverImage: getArticleCoverImageUrl(article.coverImage),
    publishedAt: article.publishedAt instanceof Date ? article.publishedAt.toISOString() : article.publishedAt,
    createdAt: article.createdAt instanceof Date ? article.createdAt.toISOString() : article.createdAt,
  }));
  const excludedFromLatest = new Set(
    selectedStories.length ? selectedStories.map((article) => article._id.toString()) : [featuredId],
  );
  const latest = articles.filter((article) => !excludedFromLatest.has(article._id.toString())).slice(0, 7);

  return (
    <>
      <PressHero articles={heroArticles} />

      {/* <section className="border-b border-[#e1e4e8] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-7 gap-y-3 px-5 py-5 sm:px-8">
          <span className="mr-1 text-[9px] font-bold uppercase tracking-[.18em] text-[#687282]">Browse sections</span>
          {categories.map((category) => (
            <Link key={category.name} href={category.href} className="text-[11px] font-semibold text-[#4c5664] transition hover:text-[#09234b]">
              {category.name}
            </Link>
          ))}
          <Link href="/news" className="ml-auto inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[.14em] text-[#09234b]">
            All coverage <ArrowUpRight size={13} />
          </Link>
        </div>
      </section> */}

      <section className="mx-auto grid max-w-[1600px] gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
        <div className="min-w-0">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#dfe3e8] pb-5">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#687282]">From the editorial desk</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-.03em] text-[#111827] sm:text-4xl">Latest coverage</h2>
            </div>
            <Link href="/news" className="mb-1 inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.14em] text-[#09234b] transition hover:text-[#526b8b]">
              View all stories <ArrowRight size={14} />
            </Link>
          </div>

          {!databaseReady && (
            <div className="mb-5 border border-[#dce4ee] bg-[#f7f8fa] p-5 text-sm leading-6 text-[#536780]">
              <strong className="text-[#09234b]">The news feed is temporarily unavailable.</strong>
              <br />Please check the MongoDB Atlas connection settings and try again.
            </div>
          )}

          {databaseReady && latest.length === 0 ? (
            <div className="border border-dashed border-[#c7d3e2] bg-[#f7f8fa] px-6 py-14 text-center">
              <Newspaper className="mx-auto text-[#7186a1]" size={30} />
              <h3 className="mt-4 font-serif text-2xl font-bold text-[#09234b]">The newsroom starts here.</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#687a91]">Published stories will appear here. Your editorial team can add the first story from the newsroom dashboard.</p>
              <Link href="/admin/articles/new" className="mt-6 inline-flex items-center gap-2 bg-[#09234b] px-5 py-3 text-[10px] font-bold uppercase tracking-[.14em] text-white transition hover:bg-[#183b68]">
                Create a story <ArrowUpRight size={14} />
              </Link>
            </div>
          ) : databaseReady ? (
            <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {latest.map((article) => <PressReleaseRow key={article._id.toString()} article={article} />)}
            </div>
          ) : null}
        </div>

        <aside className="h-fit border-t-2 border-[#0b1f3a] bg-[#f3f4f6] px-5 py-5">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.17em] text-[#687282]">
            <BookOpen size={14} /> Browse the newsroom
          </div>
          <h2 className="mt-3 font-serif text-2xl font-semibold tracking-[-.02em]">Explore topics</h2>
          <div className="mt-4 divide-y divide-[#e1e4e8]">
            {categories.map(({ name, href, description, icon: Icon }, index) => (
              <Link key={name} href={href} className="group flex items-center gap-3 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center border border-[#d1d5db] bg-white text-[#0b1f3a] transition group-hover:border-[#0b1f3a] group-hover:bg-[#0b1f3a] group-hover:text-white"><Icon size={16} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-[#111827]">{name}</span>
                  <span className="mt-1 block text-[9px] text-[#77808c]">{description}</span>
                </span>
                <span className="text-[9px] text-[#a0a9b5]">0{index + 1}</span>
              </Link>
            ))}
          </div>
        </aside>
      </section>

      {databaseReady && <TrendingSection stories={trending} />}

      {databaseReady && (
        <section className="mx-auto max-w-[1600px] px-5 py-10 sm:px-8 sm:py-14">
          <SectionHeading eyebrow="Selected by our editors" title="Editor's picks" href="/news" />
          {articles.some((article) => article.featured) ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {articles.filter((article) => article.featured).slice(0, 4).map((article) => (
                <PressReleaseRow key={article._id.toString()} article={article} />
              ))}
            </div>
          ) : (
            <p className="border-y border-[#e5e7eb] py-8 text-sm text-[#6b7280]">Editor-selected stories will appear here.</p>
          )}
        </section>
      )}

      {databaseReady && categories.map((category) => {
        const categoryArticles = articles
          .filter((article) => articleHasCategory(article, category.name))
          .slice(0, 4);
        if (!categoryArticles.length) return null;

        return (
          <section key={category.name} className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8 sm:py-10">
            <SectionHeading eyebrow="Latest stories" title={category.name} href={category.href} />
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {categoryArticles.map((article) => (
                <PressReleaseRow key={article._id.toString()} article={article} />
              ))}
            </div>
          </section>
        );
      })}

      {databaseReady && <PhotoGallerySection articles={articles} />}
      {newsletterSettings.newsletterEnabled !== false && (
        <NewsletterSection intro={newsletterSettings.newsletterIntro} />
      )}
    </>
  );
}

function SectionHeading({ eyebrow, title, href }: { eyebrow: string; title: string; href: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[#e5e7eb] pb-4">
      <div>
        <p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#6b7280]">{eyebrow}</p>
        <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-.02em] text-[#111827] sm:text-3xl">{title}</h2>
      </div>
      <Link href={href} className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[.12em] text-[#1d4ed8] hover:underline">
        View all <ArrowUpRight size={13} />
      </Link>
    </div>
  );
}

function TrendingSection({ stories }: { stories: TrendingStory[] }) {
  return (
    <section className="border-y border-[#e5e7eb] bg-white">
      <div className="mx-auto grid max-w-[1600px] gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[220px_1fr]">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#1d4ed8]">The last 7 days</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-.03em] text-[#111827]">Trending now</h2>
          <p className="mt-3 text-sm leading-6 text-[#6b7280]">Stories readers are spending time with this week.</p>
        </div>
        {stories.length ? (
          <ol className="divide-y divide-[#e5e7eb] border-y border-[#e5e7eb]">
            {stories.map(({ article, views }, index) => (
              <li key={article._id.toString()}>
                <Link href={`/article/${article.slug}`} className="group flex items-center gap-5 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]">
                  <span className="font-serif text-3xl font-semibold text-[#9ca3af]">{String(index + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[9px] font-bold uppercase tracking-[.15em] text-[#1d4ed8]">{article.category}</span>
                    <span className="mt-1 block font-serif text-lg font-semibold leading-snug text-[#111827] group-hover:text-[#1d4ed8]">{article.title}</span>
                  </span>
                  <span className="hidden shrink-0 text-[10px] text-[#6b7280] sm:block">{views.toLocaleString()} reads</span>
                  <ArrowUpRight size={16} className="shrink-0 text-[#9ca3af] group-hover:text-[#1d4ed8]" />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="border-y border-[#e5e7eb] py-8 text-sm text-[#6b7280]">
            Stories will appear here as readers visit the newsroom.
          </p>
        )}
      </div>
    </section>
  );
}

function PhotoGallerySection({ articles }: { articles: ArticleSummary[] }) {
  const photos = articles.filter((article) => articleHasCategory(article, "Photo & Gallery") && getArticleCoverImageUrl(article.coverImage)).slice(0, 6);
  if (!photos.length) return null;

  return (
    <section className="mx-auto max-w-[1600px] px-5 py-10 sm:px-8 sm:py-14">
      <SectionHeading eyebrow="In pictures" title="Photo & Gallery" href="/photo-gallery" />
      <div className="grid auto-rows-[140px] grid-cols-2 gap-3 sm:auto-rows-[180px] sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((article, index) => {
          const coverImage = getOptimizedArticleImageUrl(article.coverImage, index === 0 ? 1600 : 800);
          if (!coverImage) return null;

          return (
            <Link
              key={article._id.toString()}
              href={`/article/${article.slug}`}
              className={`group relative isolate overflow-hidden bg-[#0b1f3a] ${index === 0 ? "col-span-2 row-span-2" : ""}`}
            >
              <Image
                src={coverImage}
                alt={getArticleCoverImageAlt(article.coverImage, article.title)}
                fill
                sizes={index === 0 ? "(max-width: 640px) 100vw, 50vw" : "(max-width: 640px) 50vw, 25vw"}
                unoptimized
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-[#071b38]/85 via-transparent to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-4 font-serif text-base font-semibold leading-snug text-white sm:text-lg">
                {article.title}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function HomeContentFallback() {
  return (
    <div aria-label="Loading newsroom" aria-live="polite" role="status">
      <div className="min-h-[460px] animate-pulse bg-[#09234b] sm:min-h-[560px]" />
      <div aria-hidden="true" className="flex h-[60px] items-center gap-6 overflow-hidden border-b border-[#e1e4e8] px-5 sm:px-8">
        {[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-3 w-20 shrink-0 animate-pulse bg-[#e8ebef]" />)}
      </div>
      <section aria-hidden="true" className="mx-auto grid max-w-[1600px] gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
        <div>
          <div className="mb-6 space-y-3 border-b border-[#e1e4e8] pb-5">
            <div className="h-3 w-40 animate-pulse bg-[#e8ebef]" />
            <div className="h-9 w-56 animate-pulse bg-[#e8ebef]" />
          </div>
          <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="space-y-3">
                <div className="aspect-[1.42] animate-pulse bg-[#e8ebef]" />
                <div className="h-5 w-4/5 animate-pulse bg-[#e8ebef]" />
                <div className="h-3 w-2/5 animate-pulse bg-[#e8ebef]" />
              </div>
            ))}
          </div>
        </div>
        <div className="hidden h-[420px] animate-pulse bg-[#f3f4f6] lg:block" />
      </section>
      <div aria-hidden="true" className="h-[240px] animate-pulse border-y border-[#e5e7eb] bg-[#f3f4f6]" />
      <section aria-hidden="true" className="mx-auto grid max-w-[1600px] gap-6 px-5 py-10 sm:px-8 sm:py-14 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="space-y-3">
            <div className="aspect-[1.42] animate-pulse bg-[#e8ebef]" />
            <div className="h-5 w-4/5 animate-pulse bg-[#e8ebef]" />
          </div>
        ))}
      </section>
      <div aria-hidden="true" className="h-[180px] animate-pulse bg-[#f3f4f6]" />
    </div>
  );
}
