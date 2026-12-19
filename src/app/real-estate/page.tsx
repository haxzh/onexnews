import CategoryPage from "@/components/blog/category-page";
import { createCategoryMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = createCategoryMetadata("Real State", "Real Estate");

export default function RealEstatePage() {
  return <CategoryPage category="Real State" title="Real Estate" />;
}
