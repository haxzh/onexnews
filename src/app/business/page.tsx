import CategoryPage from "@/components/blog/category-page";
import { createCategoryMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = createCategoryMetadata("Business", "Business");

export default function BusinessPage() {
  return <CategoryPage category="Business" title="Business" />;
}
