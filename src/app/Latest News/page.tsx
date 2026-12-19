import CategoryPage from "@/components/blog/category-page";
import { createCategoryMetadata } from "@/lib/seo";

export const instant=false;
export const metadata = createCategoryMetadata("Latest News", "Latest News");

export default function Page(){return <CategoryPage category="Latest News" title="Latest News"/>}
