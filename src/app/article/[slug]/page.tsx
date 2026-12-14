import { getDb } from "@/lib/db";
import { recordArticleView } from "@/lib/article-views";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock3 } from "lucide-react";
import SiteHeader from "@/components/Navbar/page";
import SiteFooter from "@/components/layout/site-footer";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await getDb();
  const article = await db.collection("articles").findOne({ slug, status: "published" });
  return {
    title: article?.seoTitle || article?.title || "Article | ONEXNEWS",
    description: article?.seoDescription || article?.excerpt || "Read the latest from ONEXNEWS.",
  };
}

export const instant = false;

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await getDb();
  const article = await db.collection("articles").findOne({ slug, status: "published" });
  if (!article) notFound();

  await recordArticleView(db, article._id);

  return (
    <main className="min-h-screen bg-white text-[#102A56]">
      <SiteHeader />
      <article className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-16">
        <Link href="/news" className="inline-flex items-center gap-2 text-xs font-bold text-[#3970B8]">
          <ArrowLeft size={14} /> All stories
        </Link>
        <div className="mt-8">
          <span className="rounded-full bg-[#EAF0F8] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#244B80]">
            {article.category}
          </span>
          <h1 className="mt-5 font-serif text-4xl font-bold leading-tight sm:text-6xl">{article.title}</h1>
          {article.excerpt && <p className="mt-5 text-lg leading-8 text-[#64748b]">{article.excerpt}</p>}
          <div className="mt-6 flex items-center gap-3 text-xs text-[#8293aa]">
            <span className="font-bold text-[#49617f]">{article.author}</span>
            <span>·</span>
            <Clock3 size={13} />
            <span>{new Date(article.publishedAt || article.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
        {article.coverImage && (
          <img src={article.coverImage} alt={article.title} className="mt-9 max-h-[560px] w-full rounded-3xl object-cover" />
        )}
        <div className="mt-10 max-w-none text-[#334b69]">
          {String(article.content).split(/\n\s*\n/).map((paragraph, index) => (
            <p key={index} className="mb-6 whitespace-pre-wrap text-base leading-8">{paragraph}</p>
          ))}
        </div>
      </article>
      <SiteFooter />
    </main>
  );
}
