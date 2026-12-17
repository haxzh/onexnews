import type { Metadata } from "next";
import Script from "next/script";
import { Geist_Mono, Inter, Playfair_Display } from "next/font/google";
import SmoothScroll from "@/components/providers/smooth-scroll";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  icons: {
    icon: "/onex-logo.png",
    shortcut: "/favicon.ico",
    apple: "/onex-logo.png",
  },
  title: {
    default: "Onexnews - Press Box - Stories that matter",
    template: "%s | ONEXNEWS",
  },
  description: "A modern newsroom for the stories, people and ideas shaping what comes next.",
  openGraph: {
    type: "website",
    title: "Onexnews - Press Box - Stories that matter",
    description: "News, stories and media from the newsroom.",
    siteName: "Onexnews - Press Box - Stories that matter",
  },
  twitter: {
    card: "summary_large_image",
    title: "Onexnews - Press Box - Stories that matter",
    description: "News, stories and media from the newsroom.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${playfair.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <SmoothScroll>{children}</SmoothScroll>
        <Script id="onexnews-theme-init" strategy="beforeInteractive">
          {`try {
  var savedTheme = localStorage.getItem("onexnews-theme");
  var systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  var useDarkTheme = savedTheme === "dark" || (savedTheme !== "light" && systemPrefersDark);
  document.documentElement.classList.toggle("dark", useDarkTheme);
  document.documentElement.classList.toggle("light", !useDarkTheme);
} catch {
  var useDarkTheme = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", useDarkTheme);
  document.documentElement.classList.toggle("light", !useDarkTheme);
}`}
        </Script>
      </body>
    </html>
  );
}
