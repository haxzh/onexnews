import type { Metadata } from "next";
import type { ObjectId } from "mongodb";
import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import SiteHeader from "@/components/Navbar/page";
import ArticleActions from "@/components/screens/article/article-actions";
import ArticleComments from "@/components/screens/article/article-comments";
import ArticleRichBody from "@/components/screens/article/article-rich-body";
import SiteFooter from "@/components/layout/site-footer";
import PressReleaseRow from "@/components/blog/press-release-row";
import ReadingProgress from "@/components/screens/article/reading-progress";
import { formatArticleDate } from "@/lib/format-article-date";
import { getArticleContentText, parseArticleRichDocument } from "@/lib/article-rich-content";
import { getArticleCategories, getVisibleArticleCategories } from "@/lib/article-categories";
import { getArticleCoverImageAlt, getOptimizedArticleImageUrl, type ArticleCoverValue } from "@/lib/article-cover";
import { calculateArticleReadTime } from "@/lib/article-excerpt";
import { getDb } from "@/lib/db";
import { getAbsoluteUrl, getSiteUrl, serializeJsonLd } from "@/lib/seo";

type ArticlePageRecord = {
  _id: ObjectId;
  slug: string;
  title: string;
  category: string;
  primaryCategory?: string;
  secondaryCategories?: string[];
  categories?: string[];
  author?: string;
  tags?: string[];
  excerpt?: string;
  content?: string;
  coverImage?: ArticleCoverValue;
  readTimeMinutes?: number;
  seoTitle?: string;
  seoDescription?: string;
  publishedAt?: Date | string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

function getArticleDate(value: Date | string | undefined) {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const db = await getDb();
  const article = await db.collection<ArticlePageRecord>("articles").findOne(
    { slug, status: "published" },
    {
      projection: {
        slug: 1,
        title: 1,
        seoTitle: 1,
        seoDescription: 1,
        excerpt: 1,
        author: 1,
        content: 1,
        publishedAt: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    },
  );
  if (!article) {
    return {
      title: "Article not found",
      icons: {
        icon: "/onex-logo.png",
        shortcut: "/favicon.ico",
        apple: "/onex-logo.png",
      },
      robots: { index: false, follow: false },
    };
  }

  const title = article.seoTitle || article.title;
  const contentDescription = getArticleContentText(article.content || "").replace(/\s+/g, " ").trim().slice(0, 200);
  const description = article.seoDescription || article.excerpt || contentDescription;
  const url = getAbsoluteUrl(`/article/${encodeURIComponent(article.slug)}`);
  const imageUrl = getAbsoluteUrl(`/article/${encodeURIComponent(article.slug)}/opengraph-image`);
  const publishedAt = getArticleDate(article.publishedAt || article.createdAt);
  const updatedAt = getArticleDate(article.updatedAt);
  const modifiedAt = updatedAt && (!publishedAt || updatedAt > publishedAt) ? updatedAt : undefined;
  const images = [{ url: imageUrl, alt: article.title }];

  return {
    title,
    description: description || undefined,
    robots: { index: true, follow: true },
    icons: {
      icon: "/onex-logo.png",
      shortcut: "/favicon.ico",
      apple: "/onex-logo.png",
    },
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description: description || undefined,
      url,
      siteName: "ONEXNEWS",
      publishedTime: publishedAt?.toISOString(),
      modifiedTime: modifiedAt?.toISOString(),
      authors: article.author ? [article.author] : ["ONEXNEWS Desk"],
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export const instant = false;

const linkPattern = /https?:\/\/[^\s<]+/gi;

export default function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <Suspense fallback={null}>
        <ArticleMetadataRuntimeMarker />
      </Suspense>
      <Suspense fallback={<ArticleLoading />}>
        <ArticleContent params={params} />
      </Suspense>
    </>
  );
}

async function ArticleMetadataRuntimeMarker() {
  await connection();
  return null;
}

function ArticleLoading() {
  return (
    <main className="min-h-screen bg-white text-[#172033] dark:bg-slate-950 dark:text-slate-100">
      <SiteHeader />
      <p role="status" className="mx-auto max-w-[1080px] px-5 py-16 text-sm text-slate-600 dark:text-slate-300">
        Loading article…
      </p>
      <SiteFooter />
    </main>
  );
}

function renderParagraphLinks(text: string, paragraphIndex: number) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  let linkIndex = 0;

  for (const match of text.matchAll(linkPattern)) {
    const rawUrl = match[0];
    const start = match.index ?? 0;
    const trailingPunctuation = rawUrl.match(/[.,!?;:)\]]+$/)?.[0] || "";
    const href = rawUrl.slice(0, rawUrl.length - trailingPunctuation.length);

    if (!href) continue;
    parts.push(text.slice(cursor, start));
    try {
      const url = new URL(href);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Unsupported link protocol");
      parts.push(
        <a
          key={`${paragraphIndex}-${linkIndex++}`}
          href={url.toString()}
          target="_blank"
          rel="noopener noreferrer"
          className="break-words text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900 dark:text-blue-300 dark:decoration-blue-700 dark:hover:text-blue-200"
        >
          {href}
        </a>,
      );
    } catch {
      parts.push(href);
    }
    parts.push(trailingPunctuation);
    cursor = start + rawUrl.length;
  }

  parts.push(text.slice(cursor));
  return parts;
}

async function ArticleContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await io();
  const db = await getDb();
  const articlesCollection = db.collection<ArticlePageRecord>("articles");
  const article = await articlesCollection.findOne({ slug, status: "published" });
  if (!article) notFound();

  const articleCategories = getArticleCategories(article);
  const storyProjection = {
    title: 1,
    slug: 1,
    category: 1,
    primaryCategory: 1,
    secondaryCategories: 1,
    author: 1,
    excerpt: 1,
    coverImage: 1,
    publishedAt: 1,
    createdAt: 1,
  };
  const [relatedStories, latestStories] = await Promise.all([
    articlesCollection.find(
      {
        status: "published",
        _id: { $ne: article._id },
        $or: [
          { primaryCategory: { $in: articleCategories } },
          { secondaryCategories: { $in: articleCategories } },
          { category: { $in: articleCategories } },
        ],
      },
      { projection: storyProjection },
    ).sort({ publishedAt: -1, createdAt: -1 }).limit(3).toArray(),
    articlesCollection.find(
      { status: "published", _id: { $ne: article._id } },
      { projection: storyProjection },
    ).sort({ publishedAt: -1, createdAt: -1 }).limit(6).toArray(),
  ]);
  const seenStoryIds = new Set(relatedStories.map((story) => story._id.toString()));
  const moreStories = [
    ...relatedStories,
    ...latestStories.filter((story) => !seenStoryIds.has(story._id.toString())),
  ].slice(0, 3);

  const publishedAt = getArticleDate(article.publishedAt || article.createdAt);
  const publishedLabel = formatArticleDate(publishedAt);
  const content = (article.content || "").trim();
  const richDocument = parseArticleRichDocument(content);
  const plainContent = richDocument ? getArticleContentText(content) : content;
  const paragraphs = richDocument ? [] : plainContent ? plainContent.split(/\r?\n\s*\r?\n/) : [];
  const readTime = article.readTimeMinutes || calculateArticleReadTime(content);
  const siteUrl = getSiteUrl();
  const articleUrl = getAbsoluteUrl(`/article/${encodeURIComponent(article.slug)}`);
  const coverImageUrl = getOptimizedArticleImageUrl(article.coverImage, 1600);
  const coverImageData = typeof article.coverImage === "object" && article.coverImage ? article.coverImage : null;
  const articleDescription = article.seoDescription
    || article.excerpt
    || getArticleContentText(content).replace(/\s+/g, " ").trim().slice(0, 200);
  const updatedAt = getArticleDate(article.updatedAt);
  const modifiedAt = updatedAt && (!publishedAt || updatedAt > publishedAt) ? updatedAt : undefined;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        "@id": `${articleUrl}#newsarticle`,
        headline: article.title,
        ...(articleDescription ? { description: articleDescription } : {}),
        url: articleUrl,
        ...(coverImageUrl ? { image: [coverImageUrl] } : {}),
        ...(publishedAt ? { datePublished: publishedAt.toISOString() } : {}),
        ...(modifiedAt ? { dateModified: modifiedAt.toISOString() } : {}),
        ...(article.author ? { author: { "@type": "Person", name: article.author } } : {}),
        publisher: {
          "@type": "NewsMediaOrganization",
          "@id": `${siteUrl}/#organization`,
          name: "ONEXNEWS",
          url: siteUrl,
          logo: {
            "@type": "ImageObject",
            url: getAbsoluteUrl("/onex-logo.png"),
          },
        },
        articleSection: getArticleCategories(article),
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": articleUrl,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: getAbsoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "All stories", item: getAbsoluteUrl("/news") },
          { "@type": "ListItem", position: 3, name: article.title, item: articleUrl },
        ],
      },
    ],
  };

  return (
    <main className="min-h-screen bg-white text-[#172033] dark:bg-slate-950 dark:text-slate-100">
      <SiteHeader />
      <ReadingProgress />
      <article className="mx-auto max-w-[1080px] px-5 pb-16 pt-8 sm:px-8 sm:pt-12 lg:pb-24">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
        <Link
          href="/news"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-300"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          All stories
        </Link>

        <header className="mx-auto mt-10 max-w-3xl border-b border-slate-200 pb-8 dark:border-slate-800 sm:mt-14 sm:pb-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-semibold uppercase tracking-[.15em] text-blue-800 dark:text-blue-300">
            <span>{getVisibleArticleCategories(article).join(" / ")}</span>
            <span aria-hidden="true" className="text-slate-400">/</span>
            <span className="text-slate-500 dark:text-slate-400">ONEXNEWS</span>
          </div>
          <h1 className="mt-5 font-serif text-[2.4rem] font-semibold leading-[1.08] tracking-[-.035em] text-slate-950 dark:text-white sm:text-6xl">
            {article.title}
          </h1>
          {article.excerpt && (
            <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-300 sm:text-xl">
              {article.excerpt}
            </p>
          )}
          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
            {article.author ? (
              <Link href={`/author/${encodeURIComponent(article.author)}`} className="font-semibold text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-300">
                {article.author}
              </Link>
            ) : (
              <span className="font-semibold text-slate-900 dark:text-slate-100">ONEXNEWS Desk</span>
            )}
            {publishedLabel && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={publishedAt?.toISOString()}>{publishedLabel}</time>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 size={14} aria-hidden="true" />
              {readTime} min read
            </span>
          </div>
        </header>

        {coverImageUrl && (
          <figure className="mx-auto mt-9 w-full max-w-5xl sm:mt-12">
            <div className="relative aspect-[16/9] max-h-[560px] overflow-hidden bg-slate-100 dark:bg-slate-900">
              <Image
                src={coverImageUrl}
                alt={getArticleCoverImageAlt(article.coverImage, article.title)}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1080px) 90vw, 960px"
                unoptimized
                className="object-contain"
              />
            </div>
            {(coverImageData?.caption || coverImageData?.credit) && (
              <figcaption className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                {coverImageData.caption && <span>{coverImageData.caption}</span>}
                {coverImageData.credit && <span>{coverImageData.credit}</span>}
              </figcaption>
            )}
          </figure>
        )}

        {richDocument ? (
          <ArticleRichBody document={richDocument} />
        ) : (
          <div className="mx-auto mt-10 max-w-[700px] text-slate-800 dark:text-slate-200 sm:mt-14">
            {paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className={`mb-7 whitespace-pre-wrap text-[18px] leading-[1.85] sm:text-[19px] ${index === 0 ? "first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-[.9]" : ""}`}
              >
                {renderParagraphLinks(paragraph, index)}
              </p>
            ))}
          </div>
        )}
        {article.tags?.length ? (
          <nav aria-label="Article topics" className="mx-auto mt-8 flex max-w-[700px] flex-wrap gap-2">
            {article.tags.map((tag) => (
              <Link key={tag} href={`/tag/${encodeURIComponent(tag)}`} className="border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:text-blue-300">
                {tag}
              </Link>
            ))}
          </nav>
        ) : null}
        <ArticleActions slug={article.slug} title={article.title} />
        <ArticleComments slug={article.slug} />
        {moreStories.length > 0 && (
          <section aria-labelledby="more-stories-heading" className="mx-auto mt-14 max-w-[1080px] border-t border-slate-200 pt-10 dark:border-slate-800">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[.18em] text-slate-500 dark:text-slate-400">Keep reading</p>
                <h2 id="more-stories-heading" className="mt-2 font-serif text-3xl font-semibold tracking-[-.03em] text-slate-950 dark:text-white">
                  More stories
                </h2>
              </div>
              <Link href="/news" className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.14em] text-blue-800 hover:text-blue-600 dark:text-blue-300">
                All coverage <ArrowRight size={14} />
              </Link>
            </div>
            <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {moreStories.map((story) => (
                <PressReleaseRow key={story._id.toString()} article={story} />
              ))}
            </div>
          </section>
        )}
      </article>
      <SiteFooter />
    </main>
  );
}
