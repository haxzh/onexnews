import CategoryPage from "@/components/blog/category-page";
import { createCategoryMetadata } from "@/lib/seo";

export const instant=false;
export const metadata = createCategoryMetadata("Events", "Events");

export default function Page(){return <CategoryPage category="Events" title="Events"/>}
