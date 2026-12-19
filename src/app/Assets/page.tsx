import CategoryPage from "@/components/blog/category-page";
import { createCategoryMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = createCategoryMetadata("Assets", "Assets");

export default function AssetsPage() {
  return <CategoryPage category="Assets" title="Assets" />;
}
