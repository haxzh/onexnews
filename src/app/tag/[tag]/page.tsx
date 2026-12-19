import type { Metadata } from "next";
import StoryArchive from "@/components/screens/news/story-archive";
import { createPublicMetadata } from "@/lib/seo";

type Props = { params: Promise<{ tag: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  return createPublicMetadata({
    title: `${tag} news and stories`,
    description: `Browse ONEXNEWS reporting tagged ${tag}.`,
    path: `/tag/${encodeURIComponent(tag)}`,
  });
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  return <StoryArchive title={`Stories tagged “${tag}”`} initial={{ tag }} />;
}
