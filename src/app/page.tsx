import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight,ArrowUpRight,Clock3 } from "lucide-react";
import { getDb } from "@/lib/db";
import SiteHeader from "@/components/layout/site-header";
import SiteFooter from "@/components/layout/site-footer";
import FeaturedStory from "@/components/blog/featured-story";
import ArticleCard from "@/components/blog/article-card";
import QuickRead from "@/components/screens/home/quick-read";
import TopicNavigation from "@/components/screens/home/topic-navigation";
import NewsletterSection from "@/components/screens/home/newsletter-section";
import WebsiteJsonLd from "@/components/seo/website-json-ld";
export default async function Home(){
 await connection();
 let articles:any[]=[];try{const db=await getDb();articles=await db.collection("articles").find({status:"published"}).sort({featured:-1,publishedAt:-1}).limit(8).toArray();}catch(error){console.error("Homepage article query failed:",error);}
 const featured=articles.find(a=>a.featured)||articles[0];
 const cards=articles.filter(a=>a._id.toString()!==featured?._id.toString()).slice(0,4);
 return <main className="min-h-screen bg-white text-[#102A56]"><WebsiteJsonLd/><SiteHeader/>
 <section className="mx-auto max-w-7xl px-5 pb-12 pt-9 sm:px-8 sm:pt-12"><div className="mb-7 flex items-center justify-between border-b border-[#d8e1ed] pb-3"><p className="text-[10px] font-black uppercase tracking-[.22em] text-[#3970B8]">Today&apos;s perspective</p><p className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#8293aa]">News that moves you forward</p></div>
 {featured?<div className="grid gap-7 lg:grid-cols-[1.5fr_.8fr]"><FeaturedStory article={featured}/><QuickRead articles={articles} featuredId={featured._id.toString()}/></div>:<div className="rounded-[28px] bg-[#102A56] px-7 py-20 text-white sm:px-12"><p className="text-xs font-black uppercase tracking-[.2em] text-[#b9d6ff]">ONEXNEWS</p><h1 className="mt-4 max-w-3xl font-serif text-5xl font-bold sm:text-7xl">A clearer view of what matters.</h1><p className="mt-5 max-w-xl text-sm leading-7 text-white/75">Independent perspective. Clear reporting. Your newsroom is ready for its first published story.</p><Link href="/admin/login" className="mt-7 inline-flex rounded-full bg-white px-5 py-3 text-xs font-black text-[#102A56]">Open editorial dashboard <ArrowUpRight size={15} className="ml-2"/></Link></div>}</section>
 <TopicNavigation/>
 <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20"><div className="mb-7 flex items-end justify-between"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.24em] text-[#3970B8]">Freshly reported</p><h2 className="font-serif text-3xl font-bold sm:text-4xl">The latest stories</h2></div><Link href="/news" className="text-xs font-bold text-[#49617f] hover:text-[#3970B8]">View all <ArrowRight className="inline" size={14}/></Link></div>{cards.length===0?<p className="rounded-2xl border border-[#d8e1ed] bg-[#F7F9FC] p-8 text-sm text-[#71839b]">More stories will appear here as your editors publish them.</p>:<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{cards.map(a=><ArticleCard key={a._id.toString()} article={a}/>)}</div>}</section>
 <section className="bg-[#102A56] py-16 text-white"><div className="mx-auto max-w-7xl px-5 sm:px-8"><p className="mb-2 text-[10px] font-black uppercase tracking-[.22em] text-[#b9d6ff]">A wider perspective</p><h2 className="font-serif text-3xl font-bold sm:text-4xl">Explore the stories shaping tomorrow.</h2><div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[["World","/world"],["Business","/business"],["Technology","/technology"],["Politics","/politics"],["Science","/science"],["Sports","/sports"],["Culture","/culture"]].map(([name,href])=><Link href={href} key={name} className="flex items-center justify-between rounded-xl border border-white/15 bg-white/5 p-5 text-sm font-bold hover:bg-white/10">{name}<ArrowUpRight size={16}/></Link>)}</div></div></section>
 <NewsletterSection/><SiteFooter/></main>;
}
