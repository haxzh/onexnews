import CategoryPage from "@/components/blog/category-page";

export const instant = false;

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <CategoryPage title="Latest News" searchTerm={q}/>;
}
