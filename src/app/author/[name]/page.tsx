import type { Metadata } from "next";
import StoryArchive from "@/components/screens/news/story-archive";

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  return {
    title: `Stories by ${name}`,
    description: `Read reporting and stories by ${name} on ONEXNEWS.`,
  };
}

export default async function AuthorPage({ params }: Props) {
  const { name } = await params;
  return <StoryArchive title={`Stories by ${name}`} initial={{ author: name }} />;
}
