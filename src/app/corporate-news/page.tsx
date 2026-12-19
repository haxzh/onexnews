import CategoryPage from "@/components/blog/category-page";
import { createCategoryMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = createCategoryMetadata("Corporate News", "Corporate News");

export default function CorporateNewsPage() {
  return <CategoryPage category="Corporate News" title="Corporate News" />;
}
