import CategoryPage from "@/components/blog/category-page";

export const instant = false;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const searchTerm = Array.isArray(q) ? q[0] : q;

  return <CategoryPage category="Education" title="Education" searchTerm={searchTerm} />;
}
