"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, MoveUpRight, Pause, Play } from "lucide-react";
import { formatArticleDate } from "@/lib/format-article-date";
import { getArticleImageSrcSet, getOptimizedArticleImageUrl } from "@/lib/article-cover";

type PressHeroStory = {
  slug: string;
  title: string;
  category: string;
  author?: string;
  readTimeMinutes?: number;
  excerpt?: string;
  coverImage?: string;
  publishedAt?: string;
  createdAt?: string;
};

const fallbackStory: PressHeroStory = {
  slug: "",
  title: "A clearer view of the stories shaping our world.",
  category: "The latest from the newsroom",
  excerpt: "Discover the latest news, perspectives and stories from across the topics that matter.",
};

export default function PressHero({ articles }: { articles: PressHeroStory[] }) {
  const stories = articles.length ? articles : [fallbackStory];
  const canRotate = stories.length > 1;
  const trackStories = canRotate ? [...stories, stories[0]] : stories;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isSnapping, setIsSnapping] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!canRotate || isPaused || isInteracting || reducedMotion) return;

    const interval = window.setInterval(() => {
      setActiveIndex((index) => (index >= stories.length - 1 ? stories.length : index + 1));
    }, 6000);

    return () => window.clearInterval(interval);
  }, [canRotate, isInteracting, isPaused, reducedMotion, stories.length]);

  function handleTransitionEnd(event: React.TransitionEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || activeIndex !== stories.length) return;

    setIsSnapping(true);
    setActiveIndex(0);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setIsSnapping(false));
    });
  }

  function showStory(index: number) {
    setIsPaused(true);
    setIsSnapping(false);
    setActiveIndex(index);
  }

  function showNextStory() {
    setIsPaused(true);
    setActiveIndex((index) => (index >= stories.length - 1 ? stories.length : index + 1));
  }

  function showPreviousStory() {
    setIsPaused(true);
    if (activeIndex === 0 || activeIndex === stories.length) {
      setIsSnapping(true);
      setActiveIndex(stories.length - 1);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setIsSnapping(false));
      });
      return;
    }
    setActiveIndex((index) => Math.max(0, index - 1));
  }

  return (
    <section
      className="relative overflow-hidden bg-[#071b38]"
      role="region"
      aria-label="Featured latest news"
      aria-roledescription="carousel"
    >
      <div
        className="flex w-full touch-pan-y"
        aria-live="off"
        onMouseEnter={() => setIsInteracting(true)}
        onMouseLeave={() => setIsInteracting(false)}
        onFocusCapture={() => setIsInteracting(true)}
        onBlurCapture={() => setIsInteracting(false)}
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const endX = event.changedTouches[0]?.clientX;
          if (touchStartX.current === null || endX === undefined) return;
          const delta = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) < 50) return;
          if (delta < 0) showNextStory();
          else showPreviousStory();
        }}
        onTransitionEnd={handleTransitionEnd}
        style={{
          transform: `translateX(-${activeIndex * 100}%)`,
          transition: isSnapping ? "none" : "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {trackStories.map((article, index) => {
          const isDuplicate = index === stories.length;
          const isActive = index === activeIndex && !isDuplicate;
          const date = article.publishedAt || article.createdAt;
          const formattedDate = formatArticleDate(date, { day: "2-digit", month: "long", year: "numeric" });
          const storyUrl = article.slug ? `/article/${article.slug}` : "/news";

          return (
            <article
              key={`${article.slug || "fallback"}-${index}`}
              className="relative isolate flex aspect-[2.54/1] min-h-[520px] w-full shrink-0 items-end sm:min-h-[500px] md:min-h-[480px] xl:min-h-0 md:items-center"
              role="group"
              aria-roledescription="slide"
              aria-label={`Story ${Math.min(index + 1, stories.length)} of ${stories.length}`}
              aria-hidden={!isActive || undefined}
              inert={!isActive}
            >
              <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#102b4d] via-[#071b38] to-[#06152c]" />
              {article.coverImage && (
                <>
                  <picture className="absolute inset-0">
                    <source srcSet={getArticleImageSrcSet(article.coverImage, [640, 960, 1280, 1600, 2400])} sizes="100vw" />
                    <Image
                      src={getOptimizedArticleImageUrl(article.coverImage, 1600)}
                      alt=""
                      fill
                      loading={index === 0 ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : "auto"}
                      sizes="100vw"
                      unoptimized
                      aria-hidden="true"
                      className="absolute inset-0 z-0 scale-110 object-cover opacity-50 blur-2xl lg:hidden"
                    />
                  </picture>
                  <picture className="absolute inset-0">
                    <source srcSet={getArticleImageSrcSet(article.coverImage, [640, 960, 1280, 1600, 2400])} sizes="100vw" />
                    <Image
                      src={getOptimizedArticleImageUrl(article.coverImage, 1600)}
                      alt=""
                      fill
                      loading={index === 0 ? "eager" : "lazy"}
                      sizes="100vw"
                      unoptimized
                      aria-hidden="true"
                      className="absolute inset-0 z-10 object-contain object-center lg:object-cover"
                    />
                  </picture>
                </>
              )}
              <div className="absolute inset-0 z-20 bg-gradient-to-r from-[#06152c]/90 via-[#06152c]/60 to-[#06152c]/15" />
              <div className="absolute inset-0 z-20 bg-gradient-to-t from-[#06152c]/65 via-transparent to-[#06152c]/15" />
              <div className="relative z-30 mx-auto flex aspect-[2.54/1] min-h-[520px] w-full max-w-[1440px] items-end px-5 pb-16 pt-20 sm:min-h-[500px] sm:px-8 sm:pb-20 md:min-h-[480px] md:items-center md:py-20 lg:px-10 xl:min-h-0">
                <div className="w-full max-w-[820px] text-white">
                  <div className="mb-6 flex flex-wrap items-center gap-3">
                    <span className="border border-white/40 bg-white/10 px-3 py-2 text-[9px] font-black uppercase tracking-[.22em] backdrop-blur">
                      {article.category}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-[.2em] text-white/65">Featured story</span>
                  </div>
                  <h1 className="max-w-4xl font-serif text-[clamp(2.5rem,5vw,5.2rem)] font-bold leading-[.99] tracking-[-.045em]">
                    {article.title}
                  </h1>
                  {article.excerpt && (
                    <p className="mt-6 max-w-2xl text-sm leading-7 text-white/75 sm:text-base sm:leading-8">
                      {article.excerpt}
                    </p>
                  )}
                  <div className="mt-8 flex flex-wrap items-center gap-5">
                    <Link href={storyUrl} className="inline-flex items-center gap-3 bg-white px-6 py-4 text-[10px] font-black uppercase tracking-[.17em] text-[#09234b] transition hover:bg-[#e4ebf4]">
                      Read the story <ArrowUpRight size={15} />
                    </Link>
                    <span className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] font-semibold text-white/70">
                      <span>{article.author || "ONEXNEWS Desk"}</span>
                      <span className="inline-flex items-center gap-1.5"><Clock3 size={12} />{article.readTimeMinutes || 1} min read</span>
                      {formattedDate && <span className="inline-flex items-center gap-1.5"><CalendarDays size={12} />{formattedDate}</span>}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {canRotate && (
        <>
          {!reducedMotion && (
            <button
              type="button"
              aria-label={isPaused ? "Resume featured news slides" : "Pause featured news slides"}
              aria-pressed={isPaused}
              onClick={() => setIsPaused((paused) => !paused)}
              className="absolute right-5 top-5 z-20 inline-flex items-center gap-2 border border-white/40 bg-[#101820]/35 px-3 py-2 text-[9px] font-bold uppercase tracking-[.12em] text-white backdrop-blur transition hover:bg-[#101820]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:right-32"
            >
              {isPaused ? <Play size={13} /> : <Pause size={13} />}
              {isPaused ? "Resume" : "Pause"}
            </button>
          )}
          <div className="absolute bottom-5 right-5 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={showPreviousStory}
              aria-label="Previous featured story"
              className="grid h-9 w-9 place-items-center border border-white/40 bg-[#101820]/35 text-white backdrop-blur hover:bg-[#101820]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ChevronLeft size={17} />
            </button>
            <div className="flex items-center gap-1.5 px-1">
              {stories.map((story, index) => (
                <button
                  key={story.slug || index}
                  type="button"
                  aria-label={`Show story ${index + 1}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                  onClick={() => showStory(index)}
                  className={`h-2 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    index === activeIndex ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={showNextStory}
              aria-label="Next featured story"
              className="grid h-9 w-9 place-items-center border border-white/40 bg-[#101820]/35 text-white backdrop-blur hover:bg-[#101820]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </>
      )}
      <div className="absolute right-8 top-9 hidden items-center gap-2 text-[9px] font-black uppercase tracking-[.24em] text-white/60 lg:flex">
        ONEXNEWS <MoveUpRight size={13} />
      </div>
    </section>
  );
}
