import type { Metadata } from "next";
import StoryArchive from "@/components/screens/news/story-archive";
import { createCollectionStructuredData, createPublicMetadata, serializeJsonLd } from "@/lib/seo";

export const instant = false;

type NewsSearchParams = {
  q?: string;
  category?: string;
  from?: string;
  to?: string;
  sort?: string;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<NewsSearchParams>;
}): Promise<Metadata> {
  const filters = await searchParams;
  const hasFilters = Object.values(filters).some((value) => Boolean(value?.trim()));
  return createPublicMetadata({
    title: "Latest news and stories",
    description: "Search, filter and explore the stories shaping the conversation.",
    path: "/news",
    noIndex: hasFilters,
  });
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<NewsSearchParams>;
}) {
  const { q, category, from, to, sort } = await searchParams;
  const hasFilters = Boolean(q?.trim() || category?.trim() || from?.trim() || to?.trim() || sort?.trim());
  const structuredData = hasFilters
    ? null
    : createCollectionStructuredData(
        "Latest News",
        "/news",
        "Search, filter and explore the stories shaping the conversation.",
      );
  return (
    <>
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
      )}
      <StoryArchive
        title="Latest News"
        initial={{
          q,
          category,
          from,
          to,
          sort: sort === "popular" ? "popular" : "recent",
        }}
      />
    </>
  );
}
