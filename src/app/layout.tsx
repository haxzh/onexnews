import type { Metadata } from "next";
import { Geist_Mono, Inter, Playfair_Display } from "next/font/google";
import SmoothScroll from "@/components/providers/smooth-scroll";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  title: {
    default: "ONEXNEWS | News, stories & media",
    template: "%s | ONEXNEWS",
  },
  description: "A modern newsroom for the stories, people and ideas shaping what comes next.",
  openGraph: {
    type: "website",
    title: "ONEXNEWS",
    description: "News, stories and media from the newsroom.",
    siteName: "ONEXNEWS",
  },
  twitter: {
    card: "summary_large_image",
    title: "ONEXNEWS",
    description: "News, stories and media from the newsroom.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
