import Image from "next/image";
import type { ReactNode } from "react";
import type { ArticleRichBlock, ArticleRichDocument, ArticleRichInline } from "@/lib/article-rich-content";
import { getOptimizedArticleImageUrl } from "@/lib/article-cover";

function renderInline(inline: ArticleRichInline, key: number): ReactNode {
  if (inline.type === "image") {
    return (
      <Image
        key={key}
        src={getOptimizedArticleImageUrl(inline.src, 1000)}
        alt={inline.alt}
        width={1200}
        height={800}
        sizes="(max-width: 700px) 100vw, 700px"
        unoptimized
        className="my-5 h-auto max-w-full"
      />
    );
  }

  let content: ReactNode = inline.text;
  if (inline.bold) content = <strong>{content}</strong>;
  if (inline.italic) content = <em>{content}</em>;
  if (inline.underline) content = <u>{content}</u>;
  if (inline.strike) content = <s>{content}</s>;
  if (inline.href) {
    content = (
      <a
        href={inline.href}
        target={inline.href.startsWith("http") ? "_blank" : undefined}
        rel={inline.href.startsWith("http") ? "noopener noreferrer" : undefined}
        className="break-words text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900 dark:text-blue-300 dark:decoration-blue-700 dark:hover:text-blue-200"
      >
        {content}
      </a>
    );
  }
  return <span key={key} className="whitespace-pre-wrap">{content}</span>;
}

function renderTextBlock(block: Extract<ArticleRichBlock, { children: ArticleRichInline[] }>, index: number) {
  const children = block.children.map(renderInline);
  if (block.type === "heading") {
    return block.level === 3
      ? <h3 key={index} className="mb-4 mt-8 font-serif text-2xl font-semibold text-slate-950 dark:text-white">{children}</h3>
      : <h2 key={index} className="mb-4 mt-9 font-serif text-3xl font-semibold text-slate-950 dark:text-white">{children}</h2>;
  }
  if (block.type === "blockquote") {
    return <blockquote key={index} className="my-7 border-l-4 border-blue-800 pl-5 font-serif text-xl italic leading-relaxed text-slate-700 dark:border-blue-300 dark:text-slate-300">{children}</blockquote>;
  }
  return (
    <p
      key={index}
      className={`mb-7 whitespace-pre-wrap text-[18px] leading-[1.85] sm:text-[19px] ${index === 0 ? "first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-[.9]" : ""}`}
    >
      {children}
    </p>
  );
}

function renderBlock(block: ArticleRichBlock, index: number) {
  if (block.type === "paragraph" || block.type === "heading" || block.type === "blockquote") {
    return renderTextBlock(block, index);
  }
  if (block.type === "horizontalRule") {
    return <hr key={index} className="my-8 border-slate-200 dark:border-slate-700" />;
  }
  if (block.type === "list") {
    const ListTag = block.ordered ? "ol" : "ul";
    return (
      <ListTag key={index} className={`${block.ordered ? "list-decimal" : "list-disc"} mb-7 space-y-2 pl-7 text-[18px] leading-[1.8] sm:text-[19px]`}>
        {block.items.map((item, itemIndex) => <li key={itemIndex}>{item.map(renderInline)}</li>)}
      </ListTag>
    );
  }
  if (block.type === "video") {
    return (
    <figure key={index} className="my-8">
      {block.mode === "upload" ? (
        <video src={block.src} controls preload="metadata" playsInline aria-label={block.title} className="aspect-video w-full bg-black" />
      ) : (
        <iframe
          src={block.src}
          title={block.title}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="aspect-video w-full border-0"
        />
      )}
      {block.title !== "Embedded video" && (
        <figcaption className="mt-2 text-sm text-slate-500 dark:text-slate-400">{block.title}</figcaption>
      )}
    </figure>
    );
  }
  return <hr key={index} className="my-8 border-slate-200 dark:border-slate-700" />;
}

export default function ArticleRichBody({ document }: { document: ArticleRichDocument }) {
  return <div className="mx-auto mt-10 max-w-[700px] text-slate-800 dark:text-slate-200 sm:mt-14">{document.blocks.map(renderBlock)}</div>;
}
