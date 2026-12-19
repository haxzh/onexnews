import Link from "next/link";
import { ArrowLeft, Globe2 } from "lucide-react";
import { createPublicMetadata } from "@/lib/seo";

export const metadata = createPublicMetadata({
  title: "Editorial Policy",
  description: "Explore the latest editorial policy stories, analysis and perspectives from ONEXNEWS.",
  path: "/editorial-policy",
});

export default function Page(){return <main className="min-h-[70vh] bg-white text-[#102A56]"><section className="bg-[#102A56] text-white"><div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24"><p className="mb-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-[.22em] text-[#b9d6ff]"><Globe2 size={14}/> ONEXNEWS / EDITORIAL-POLICY</p><h1 className="font-serif text-4xl font-bold sm:text-6xl">Editorial Policy</h1><p className="mt-5 max-w-2xl text-sm leading-7 text-white/75">Explore the latest editorial policy stories, analysis and perspectives from ONEXNEWS.</p></div></section><section className="mx-auto max-w-7xl px-5 py-12 sm:px-8"><div className="rounded-2xl border border-[#d8e1ed] bg-[#F7F9FC] p-7 sm:p-10"><h2 className="font-serif text-2xl font-bold">Stories coming into focus</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-[#64748b]">This section is ready for ONEXNEWS articles, reports and editorial updates. Connect your content source to publish stories here.</p><Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#102A56] px-5 py-3 text-xs font-bold text-white hover:bg-[#244B80]"><ArrowLeft size={14}/> Back to homepage</Link></div></section></main>}
