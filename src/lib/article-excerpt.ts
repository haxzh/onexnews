import { getArticleContentText } from "@/lib/article-rich-content";

const EXCERPT_MAX_LENGTH = 200;
const EXCERPT_TARGET_LENGTH = 160;

export function generateArticleExcerpt(content: string) {
  const text = getArticleContentText(content).replace(/\s+/g, " ").trim();
  if (!text) return "";

  const sentences = text.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [];
  let excerpt = "";

  for (const sentence of sentences) {
    const candidate = `${excerpt}${excerpt ? " " : ""}${sentence.trim()}`;
    if (candidate.length > EXCERPT_MAX_LENGTH) break;
    excerpt = candidate;
    if (excerpt.length >= EXCERPT_TARGET_LENGTH) break;
  }

  return excerpt;
}

export function calculateArticleReadTime(content: string) {
  const words = getArticleContentText(content).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
