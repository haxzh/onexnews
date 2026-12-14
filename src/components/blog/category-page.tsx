import Link from "next/link";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import { ArrowUpRight } from "lucide-react";
import ArticleCard from "@/components/blog/article-card";
import SiteHeader from "@/components/layout/site-header";
import SiteFooter from "@/components/layout/site-footer";
export default async function CategoryPage({category,title}:{category?:string;title:string}){
 await connection();
 const db=await getDb();const filter:Record<string,unknown>={status:"published"};if(category)filter.category={$regex:`^${category}$`,$options:"i"};
 const articles=await db.collection("articles").find(filter).sort({featured:-1,publishedAt:-1}).limit(24).toArray();
 return <main className="min-h-screen bg-white text-[#102A56]"><SiteHeader/><section className="bg-[#102A56] text-white"><div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20"><p className="mb-3 text-[10px] font-black uppercase tracking-[.2em] text-[#b9d6ff]">ONEXNEWS / THE NEWSROOM</p><h1 className="font-serif text-4xl font-bold sm:text-6xl">{title}</h1><p className="mt-4 max-w-xl text-sm leading-7 text-white/70">Reporting, context and perspectives on the stories shaping our world.</p></div></section><section className="mx-auto max-w-7xl px-5 py-12 sm:px-8"><div className="mb-7 flex items-end justify-between"><div><p className="text-[10px] font-black uppercase tracking-[.2em] text-[#3970B8]">Latest coverage</p><h2 className="mt-2 font-serif text-2xl font-bold">Stories and analysis</h2></div><span className="text-xs text-[#8293aa]">{articles.length} stories</span></div>{articles.length===0?<div className="rounded-2xl border border-[#d8e1ed] bg-[#F7F9FC] p-10 text-center"><h3 className="font-serif text-xl font-bold">New stories are on the way</h3><p className="mt-2 text-sm text-[#71839b]">Our editors are preparing coverage for this section. Check back soon.</p></div>:<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{articles.map(a=><ArticleCard key={a._id.toString()} article={a} variant="compact"/>)}</div>}</section><SiteFooter/></main>;
}
