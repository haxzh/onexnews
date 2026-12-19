import SiteHeader from "@/components/Navbar/page";
import SiteFooter from "@/components/layout/site-footer";
import AboutIntro from "@/components/about/about-intro";
import { createPublicMetadata } from "@/lib/seo";

export const metadata = createPublicMetadata({
  title: "About ONEXNEWS",
  description: "ONEXNEWS brings stories, ideas and perspectives into focus with context that matters.",
  path: "/about",
});

export default function Page(){return <main className="min-h-screen bg-white text-[#102A56]"><SiteHeader/><AboutIntro/><SiteFooter/></main>}
