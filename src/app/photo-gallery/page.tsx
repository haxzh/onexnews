import CategoryPage from "@/components/blog/category-page";
import { createCategoryMetadata } from "@/lib/seo";

export const instant = false;
export const metadata = createCategoryMetadata("Photo & Gallery", "Photo & Gallery");

export default function PhotoGalleryPage() {
  return <CategoryPage category="Photo & Gallery" title="Photo & Gallery" />;
}
