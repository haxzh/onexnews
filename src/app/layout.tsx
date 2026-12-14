import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import SmoothScroll from "@/components/providers/smooth-scroll";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  title: {
    default: "PRESS BOX | News, stories & media",
    template: "%s | PRESS BOX",
  },
  description: "A modern newsroom for the stories, people and ideas shaping what comes next.",
  openGraph: {
    type: "website",
    title: "PRESS BOX",
    description: "News, stories and media from the newsroom.",
    siteName: "PRESS BOX",
  },
  twitter: {
    card: "summary_large_image",
    title: "PRESS BOX",
    description: "News, stories and media from the newsroom.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
