import { z } from "zod";

const imageUrlSchema = z.string().url().refine((value) => {
  const url = new URL(value);
  return url.protocol === "https:" && url.hostname === "res.cloudinary.com";
});

const linkUrlSchema = z.string().max(2048).refine((value) => {
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol);
  } catch {
    return false;
  }
});

const inlineTextSchema = z.object({
  type: z.literal("text"),
  text: z.string().max(100000),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  strike: z.boolean().optional(),
  href: linkUrlSchema.optional(),
}).strict();

const inlineImageSchema = z.object({
  type: z.literal("image"),
  src: imageUrlSchema,
  alt: z.string().max(300),
}).strict();

const inlineSchema = z.discriminatedUnion("type", [inlineTextSchema, inlineImageSchema]);

const inlineChildrenSchema = z.array(inlineSchema).max(2000);
const paragraphBlockSchema = z.object({
  type: z.literal("paragraph"),
  children: inlineChildrenSchema,
}).strict();
const headingBlockSchema = z.object({
  type: z.literal("heading"),
  level: z.union([z.literal(2), z.literal(3)]),
  children: inlineChildrenSchema,
}).strict();
const blockquoteBlockSchema = z.object({
  type: z.literal("blockquote"),
  children: inlineChildrenSchema,
}).strict();

const listBlockSchema = z.object({
  type: z.literal("list"),
  ordered: z.boolean(),
  items: z.array(z.array(inlineSchema).max(2000)).max(500),
}).strict();

const videoBlockSchema = z.object({
  type: z.literal("video"),
  mode: z.enum(["upload", "embed"]),
  src: z.string().url(),
  title: z.string().max(300),
}).strict().refine((block) => (
  block.mode === "upload" ? isUploadedVideoUrl(block.src) : normalizeVideoEmbedUrl(block.src) === block.src
));

const richBlockSchema = z.union([
  paragraphBlockSchema,
  headingBlockSchema,
  blockquoteBlockSchema,
  listBlockSchema,
  videoBlockSchema,
  z.object({ type: z.literal("horizontalRule") }).strict(),
]);

const richDocumentSchema = z.object({
  version: z.literal(1),
  blocks: z.array(richBlockSchema).max(500),
}).strict();

export type ArticleRichInline = z.infer<typeof inlineSchema>;
export type ArticleRichBlock = z.infer<typeof richBlockSchema>;
export type ArticleRichDocument = z.infer<typeof richDocumentSchema>;

export function normalizeVideoEmbedUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:") return undefined;

  const host = url.hostname.toLowerCase();
  const youtubeHosts = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com", "www.youtube-nocookie.com"]);
  if (youtubeHosts.has(host)) {
    const videoId = host === "youtu.be"
      ? url.pathname.split("/").filter(Boolean)[0]
      : url.pathname === "/watch"
        ? url.searchParams.get("v")
        : url.pathname.split("/").filter(Boolean).at(-1);
    if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return undefined;
    return `https://www.youtube-nocookie.com/embed/${videoId}`;
  }

  if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
    const videoId = url.pathname.split("/").filter(Boolean).at(-1);
    if (!videoId || !/^\d{1,20}$/.test(videoId)) return undefined;
    return `https://player.vimeo.com/video/${videoId}`;
  }

  return undefined;
}

export function isUploadedVideoUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && url.hostname === "res.cloudinary.com"
      && url.pathname.includes("/video/upload/");
  } catch {
    return false;
  }
}

export function isAllowedArticleImageUrl(value: string) {
  return imageUrlSchema.safeParse(value).success;
}

function isAllowedLinkUrl(value: string) {
  return linkUrlSchema.safeParse(value).success;
}

export function isSafeArticleLink(value: string) {
  return isAllowedLinkUrl(value);
}

export function parseArticleRichDocument(content: string): ArticleRichDocument | null {
  try {
    const value: unknown = JSON.parse(content);
    const parsed = richDocumentSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function getArticleContentText(content: string) {
  const document = parseArticleRichDocument(content);
  if (!document) return content;

  return document.blocks.map((block) => {
    if (block.type === "video") return block.title;
    if (block.type === "horizontalRule") return "";
    if (block.type === "list") {
      return block.items.map((item) => item.map((inline) => inline.type === "text" ? inline.text : inline.alt).join("")).join("\n");
    }
    return block.children.map((inline) => inline.type === "text" ? inline.text : inline.alt).join("");
  }).join("\n");
}

export function articleContentToEditorHtml(content: string) {
  const document = parseArticleRichDocument(content);
  if (!document) {
    const paragraphs = content.trim().split(/\r?\n\s*\r?\n/).filter(Boolean);
    return paragraphs.length
      ? paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\r?\n/g, "<br>")}</p>`).join("")
      : "<p><br></p>";
  }

  return document.blocks.map((block) => {
    if (block.type === "horizontalRule") return "<hr>";
    if (block.type === "video") {
      const title = escapeHtml(block.title || "Article video");
      const src = escapeAttribute(block.src);
      return block.mode === "upload"
        ? `<figure><video src="${src}" controls preload="metadata" playsinline aria-label="${title}"></video></figure><p><br></p>`
        : `<figure><iframe src="${src}" title="${title}" allowfullscreen loading="lazy"></iframe></figure><p><br></p>`;
    }
    if (block.type === "list") {
      const tag = block.ordered ? "ol" : "ul";
      return `<${tag}>${block.items.map((item) => `<li>${inlineToEditorHtml(item)}</li>`).join("")}</${tag}>`;
    }
    if (block.type === "blockquote") return `<blockquote><p>${inlineToEditorHtml(block.children)}</p></blockquote>`;
    if (block.type === "heading") return `<h${block.level || 2}>${inlineToEditorHtml(block.children)}</h${block.level || 2}>`;
    return `<p>${inlineToEditorHtml(block.children) || "<br>"}</p>`;
  }).join("") || "<p><br></p>";
}

function inlineToEditorHtml(inlines: ArticleRichInline[]) {
  return inlines.map((inline) => {
    if (inline.type === "image") {
      return `<img src="${escapeAttribute(inline.src)}" alt="${escapeAttribute(inline.alt)}">`;
    }
    let text = escapeHtml(inline.text);
    if (inline.href) text = `<a href="${escapeAttribute(inline.href)}">${text}</a>`;
    if (inline.strike) text = `<s>${text}</s>`;
    if (inline.underline) text = `<u>${text}</u>`;
    if (inline.italic) text = `<em>${text}</em>`;
    if (inline.bold) text = `<strong>${text}</strong>`;
    return text;
  }).join("");
}

export function articleRichDocumentFromEditorHtml(html: string): ArticleRichDocument {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const blocks: ArticleRichBlock[] = [];

  function pushTextBlock(type: "paragraph" | "heading" | "blockquote", children: ArticleRichInline[], level?: 2 | 3) {
    if (!children.length) return;
    if (type === "paragraph") blocks.push({ type, children });
    else if (type === "heading") blocks.push({ type, level: level || 2, children });
    else blocks.push({ type, children });
  }

  function parseInline(node: Node, marks: Omit<Extract<ArticleRichInline, { type: "text" }>, "type" | "text"> = {}): ArticleRichInline[] {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || "";
      return text ? [{ type: "text", text, ...marks }] : [];
    }
    if (!(node instanceof HTMLElement)) return [];

    const tag = node.tagName.toLowerCase();
    if (tag === "script" || tag === "style" || tag === "svg" || tag === "iframe" || tag === "video") return [];
    if (tag === "br") return [{ type: "text", text: "\n", ...marks }];
    if (tag === "img") {
      const src = node.getAttribute("src") || "";
      const alt = (node.getAttribute("alt") || "").slice(0, 300);
      return isAllowedArticleImageUrl(src) ? [{ type: "image", src, alt }] : [];
    }

    const nextMarks = { ...marks };
    if (tag === "strong" || tag === "b") nextMarks.bold = true;
    if (tag === "em" || tag === "i") nextMarks.italic = true;
    if (tag === "u") nextMarks.underline = true;
    if (tag === "s" || tag === "strike" || tag === "del") nextMarks.strike = true;
    if (tag === "a") {
      const href = node.getAttribute("href") || "";
      if (isAllowedLinkUrl(href)) nextMarks.href = href;
    }
    return Array.from(node.childNodes).flatMap((child) => parseInline(child, nextMarks));
  }

  function parseVideo(node: Element): ArticleRichBlock | undefined {
    const tag = node.tagName.toLowerCase();
    if (tag === "iframe") {
      const src = normalizeVideoEmbedUrl(node.getAttribute("src") || "");
      if (!src) return undefined;
      return { type: "video", mode: "embed", src, title: (node.getAttribute("title") || "Embedded video").slice(0, 300) };
    }
    if (tag === "video") {
      const src = node.getAttribute("src") || node.querySelector("source")?.getAttribute("src") || "";
      if (!isUploadedVideoUrl(src)) return undefined;
      return { type: "video", mode: "upload", src, title: (node.getAttribute("aria-label") || "Uploaded video").slice(0, 300) };
    }
    if (tag === "figure") {
      const media = node.querySelector("iframe, video");
      return media ? parseVideo(media) : undefined;
    }
    return undefined;
  }

  function parseParagraph(node: Element, type: "paragraph" | "heading" | "blockquote", level?: 2 | 3) {
    let inline: ArticleRichInline[] = [];
    for (const child of Array.from(node.childNodes)) {
      const video = child instanceof Element ? parseVideo(child) : undefined;
      if (video) {
        pushTextBlock(type, inline, level);
        blocks.push(video);
        inline = [];
      } else {
        inline.push(...parseInline(child));
      }
    }
    pushTextBlock(type, inline, level);
  }

  function parseBlock(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || "";
      if (text.trim()) pushTextBlock("paragraph", [{ type: "text", text }]);
      return;
    }
    if (!(node instanceof HTMLElement)) return;

    const tag = node.tagName.toLowerCase();
    if (tag === "script" || tag === "style" || tag === "svg") return;
    if (tag === "hr") {
      blocks.push({ type: "horizontalRule" });
      return;
    }
    if (tag === "img") {
      const image = parseInline(node);
      if (image.length) pushTextBlock("paragraph", image);
      return;
    }
    const video = parseVideo(node);
    if (video) {
      blocks.push(video);
      return;
    }
    if (tag === "p") {
      parseParagraph(node, "paragraph");
      return;
    }
    if (tag === "h1" || tag === "h2" || tag === "h3" || tag === "h4") {
      parseParagraph(node, "heading", tag === "h3" || tag === "h4" ? 3 : 2);
      return;
    }
    if (tag === "blockquote") {
      parseParagraph(node, "blockquote");
      return;
    }
    if (tag === "ul" || tag === "ol") {
      const items = Array.from(node.querySelectorAll(":scope > li"))
        .map((item) => Array.from(item.childNodes).flatMap((child) => parseInline(child)))
        .filter((item) => item.length);
      if (items.length) blocks.push({ type: "list", ordered: tag === "ol", items });
      return;
    }
    Array.from(node.childNodes).forEach(parseBlock);
  }

  Array.from(parsed.body.childNodes).forEach(parseBlock);
  return richDocumentSchema.parse({ version: 1, blocks });
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function escapeAttribute(value: string) {
  return escapeHtml(value);
}
