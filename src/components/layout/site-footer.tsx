import Link from "next/link";
import { ArrowUpRight, Mail, Newspaper } from "lucide-react";

const coverageLinks = [
  ["Education", "/Education"],
  ["Business", "/business"],
  ["Real Estate", "/Real State"],
  ["Events", "/Events"],
  ["Assets", "/Assets"],
  ["Photo & Gallery", "/photo-gallery"],
  ["Corporate News", "/corporate-news"],
  ["CSR Activity", "/csr-activity"],
];

const footerLinks = [
  ["About the newsroom", "/about"],
  ["Editorial policy", "/editorial-policy"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy-policy"],
  ["Terms", "/terms"],
  ["RSS feed", "/rss.xml"],
];

export default function SiteFooter() {
  return (
    <footer className="bg-[#0b1f3a] text-white">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[1.2fr_.8fr_.8fr] lg:gap-14 lg:py-16">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center border border-white/25 text-white"><Newspaper size={21} /></span>
            <span className="text-[25px] font-black tracking-[-.055em]">ONEXNEWS</span>
          </Link>
          <p className="mt-5 max-w-lg text-sm leading-7 text-white/65">
            Independent perspective. Clear reporting. Explore newsroom coverage, discover new topics, and connect with our editorial desk.
          </p>
          <div className="mt-6 flex flex-wrap gap-4">
            <Link href="/news" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-white transition hover:text-blue-200">
              Explore coverage <ArrowUpRight size={14} />
            </Link>
            <Link href="/#newsletter" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-white transition hover:text-blue-200">
              Subscribe <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>

        <div>
          <p className="text-[10px] font-black uppercase tracking-[.22em] text-white/50">Coverage</p>
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-white/75">
            {coverageLinks.map(([label, href]) => (
              <Link key={href} href={href} className="transition hover:text-white">{label}</Link>
            ))}
          </div>
        </div>

        <div className="grid content-start gap-8 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.22em] text-white/50">About</p>
            <div className="mt-5 grid gap-3 text-sm text-white/75">
              {footerLinks.map(([label, href]) => (
                <Link key={href} href={href} className="transition hover:text-white">{label}</Link>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.22em] text-white/50">Editorial desk</p>
            <p className="mt-4 text-sm leading-6 text-white/65">For press enquiries, story ideas, and newsroom support, contact our team.</p>
            <Link href="/contact" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-blue-200">
              <Mail size={15} /> Contact the desk
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 px-5 py-5 text-[10px] text-white/45 sm:flex-row sm:px-8">
          <span>© ONEXNEWS. All rights reserved.</span>
          <span>Independent reporting. Clear perspective.</span>
        </div>
      </div>
    </footer>
  );
}
