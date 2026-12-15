import type { Metadata } from "next";
import StoryArchive from "@/components/screens/news/story-archive";

type Props = { params: Promise<{ tag: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  return {
    title: `${tag} news and stories`,
    description: `Browse ONEXNEWS reporting tagged ${tag}.`,
  };
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  return <StoryArchive title={`Stories tagged “${tag}”`} initial={{ tag }} />;
}
