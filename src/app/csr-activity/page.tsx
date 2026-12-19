import CategoryPage from "@/components/blog/category-page";
import { createCategoryMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = createCategoryMetadata("CSR Activity", "CSR Activity");

export default function CsrActivityPage() {
  return <CategoryPage category="CSR Activity" title="CSR Activity" />;
}
