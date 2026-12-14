import Link from "next/link";
import { ArrowUpRight, Mail, Newspaper } from "lucide-react";

const footerLinks = [
  ["About the newsroom", "/about"],
  ["Editorial policy", "/editorial-policy"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy-policy"],
  ["Terms", "/terms"],
];

export default function SiteFooter() {
  return (
    <footer className="bg-[#071b38] text-white">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.25fr_.75fr] lg:py-16">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center border border-white/25 text-white"><Newspaper size={21}/></span>
            <span className="text-[25px] font-black tracking-[-.055em]">PRESS BOX</span>
          </Link>
          <p className="mt-5 max-w-lg text-sm leading-7 text-white/65">
            A modern newsroom for the stories, people and ideas shaping what comes next. Explore the latest coverage, discover our topics and connect with the editorial desk.
          </p>
          <Link href="/news" className="mt-6 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-white transition hover:text-[#b9cbe2]">
            Explore the newsroom <ArrowUpRight size={14}/>
          </Link>
        </div>
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.22em] text-white/45">Explore</p>
            <div className="mt-5 grid gap-3 text-sm text-white/75">
              {footerLinks.map(([label, href]) => <Link key={href} href={href} className="transition hover:text-white">{label}</Link>)}
            </div>
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.22em] text-white/45">Editorial desk</p>
            <p className="mt-5 text-sm leading-6 text-white/65">For press enquiries, story ideas and newsroom support, get in touch with our team.</p>
            <Link href="/contact" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-[#b9cbe2]"><Mail size={15}/> Contact the desk</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 px-5 py-5 text-[10px] text-white/45 sm:flex-row sm:px-8">
          <span>© {new Date().getFullYear()} PRESS BOX. All rights reserved.</span>
          <span>Independent reporting. Clear perspective.</span>
        </div>
      </div>
    </footer>
  );
}
