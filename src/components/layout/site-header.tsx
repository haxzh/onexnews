import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Menu, Search } from "lucide-react";
import onexLogo from "../../assets/logoonexnews/onex logo.png";

const sections = [
  ["Latest News", "/news"],
  ["Education", "/Education"],
  ["Real Estate", "/Real State"],
  ["Events", "/Events"],
  ["Assets", "/Assets"],
  ["Photo & Gallery", "/Photo & Gallery"],
  ["Entertainment", "/entertainment"],
  ["Health", "/health"],
  ["Culture", "/culture"],
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full bg-white text-[#09234b] shadow-[0_2px_12px_rgba(9,35,75,0.07)]">
      <div className="border-b border-[#dce4ef]">
        <div className="mx-auto flex min-h-[82px] max-w-[1440px] items-center justify-between gap-5 px-4 py-3 sm:px-7 lg:px-10">
          <Link href="/" aria-label="Press Box home" className="flex shrink-0 items-center gap-3">
            <Image
              src={onexLogo}
              alt="Press Box logo"
              priority
              className="h-[48px] w-[88px] object-contain sm:h-[54px] sm:w-[104px]"
            />
            <span className="h-9 w-px bg-[#d7e0ec]" />
            <span className="whitespace-nowrap text-[19px] font-extrabold tracking-[-0.045em] text-[#09234b] sm:text-[22px]">
              PRESS BOX
            </span>
          </Link>

          <form action="/news" role="search" className="hidden w-full max-w-[440px] flex-1 md:block">
            <label className="flex h-[42px] items-center gap-3 border border-[#b9c8dc] bg-white px-4 transition focus-within:border-[#09234b] focus-within:ring-2 focus-within:ring-[#09234b]/10">
              <input
                name="q"
                aria-label="Search news and multimedia"
                placeholder="Search news and multimedia"
                className="min-w-0 flex-1 bg-transparent text-[13px] text-[#09234b] outline-none placeholder:text-[#71829b]"
              />
              <button type="submit" aria-label="Search" className="text-[#09234b] transition hover:text-[#315783]">
                <Search size={19} strokeWidth={2.4} />
              </button>
            </label>
          </form>

          <div className="hidden shrink-0 items-center gap-6 text-[13px] font-medium lg:flex">
            <Link href="/Photo & Gallery" className="transition hover:text-[#42658f]">
              Media Library
            </Link>
            <span className="h-7 w-px bg-[#d7e0ec]" />
            <Link href="/admin/login" className="inline-flex items-center gap-1.5 transition hover:text-[#42658f]">
              Editor Login <ArrowUpRight size={14} />
            </Link>
          </div>

          <details className="relative md:hidden">
            <summary className="grid h-10 w-10 cursor-pointer list-none place-items-center border border-[#cbd6e5] text-[#09234b] [&::-webkit-details-marker]:hidden">
              <Menu size={20} />
            </summary>
            <div className="absolute right-0 top-12 z-50 grid w-[min(86vw,320px)] gap-1 border border-[#dce4ef] bg-white p-3 shadow-xl">
              <form action="/news" className="mb-2 flex h-10 items-center gap-2 border border-[#cbd6e5] px-3">
                <Search size={16} />
                <input name="q" placeholder="Search news and multimedia" className="min-w-0 flex-1 bg-transparent text-xs outline-none" />
              </form>
              {sections.map(([name, href]) => (
                <Link key={name} href={href} className="px-3 py-2.5 text-sm font-semibold text-[#09234b] transition hover:bg-[#edf2f8]">
                  {name}
                </Link>
              ))}
              <Link href="/admin/login" className="mt-1 border-t border-[#dce4ef] px-3 py-3 text-sm font-semibold text-[#09234b]">
                Editor Login
              </Link>
            </div>
          </details>
        </div>
      </div>

      <nav aria-label="Main navigation" className="hidden border-b border-[#dce4ef] md:block">
        <div className="mx-auto flex max-w-[1440px] items-center gap-7 overflow-x-auto px-4 sm:px-7 lg:gap-9 lg:px-10">
          {sections.map(([name, href], index) => (
            <Link
              key={name}
              href={href}
              className={`relative flex h-[53px] shrink-0 items-center text-[12px] font-semibold transition-colors hover:text-[#42658f] ${index === 0 ? "text-[#09234b] after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-[#09234b]" : "text-[#344b6b]"}`}
            >
              {name}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
