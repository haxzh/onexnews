import StoryArchive from "@/components/screens/news/story-archive";

export const instant = false;

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; from?: string; to?: string; sort?: string }>;
}) {
  const { q, category, from, to, sort } = await searchParams;
  return (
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
  );
}
