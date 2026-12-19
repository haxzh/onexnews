import type { Metadata } from "next";
import CategoryPage from "@/components/blog/category-page";
import { createCategoryMetadata } from "@/lib/seo";

export const instant = false;

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  const searchTerm = Array.isArray(q) ? q[0] : q;
  return createCategoryMetadata("Education", "Education", Boolean(searchTerm?.trim()));
}

export default async function Page({
  searchParams,
}: Props) {
  const { q } = await searchParams;
  const searchTerm = Array.isArray(q) ? q[0] : q;

  return <CategoryPage category="Education" title="Education" searchTerm={searchTerm} />;
}
