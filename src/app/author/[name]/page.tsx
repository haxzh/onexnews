import type { Metadata } from "next";
import StoryArchive from "@/components/screens/news/story-archive";
import { createPublicMetadata } from "@/lib/seo";

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  return createPublicMetadata({
    title: `Stories by ${name}`,
    description: `Read reporting and stories by ${name} on ONEXNEWS.`,
    path: `/author/${encodeURIComponent(name)}`,
  });
}

export default async function AuthorPage({ params }: Props) {
  const { name } = await params;
  return <StoryArchive title={`Stories by ${name}`} initial={{ author: name }} />;
}
