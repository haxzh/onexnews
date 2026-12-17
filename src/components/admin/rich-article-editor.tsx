"use client";

import { useRef, useState, type ClipboardEvent as ReactClipboardEvent } from "react";
import {
  Bold,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  UploadCloud,
  Undo2,
  Video,
} from "lucide-react";
import {
  articleContentToEditorHtml,
  articleRichDocumentFromEditorHtml,
  isAllowedArticleImageUrl,
  isSafeArticleLink,
  normalizeVideoEmbedUrl,
} from "@/lib/article-rich-content";

type Props = {
  content: string;
  onChange: (content: string) => void;
  onUpload: (file: File, kind: "image" | "video") => Promise<string>;
  onValidationChange: (invalid: boolean) => void;
};

export default function RichArticleEditor({ content, onChange, onUpload, onValidationChange }: Props) {
  const [initialMarkup] = useState(() => ({ __html: articleContentToEditorHtml(content) }));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const editorRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  function rememberSelection() {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (editor && selection?.rangeCount && editor.contains(selection.anchorNode)) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  }

  function restoreSelection() {
    const editor = editorRef.current;
    if (!editor) return null;
    const selection = window.getSelection();
    let range = savedRangeRef.current;
    if (!range || !editor.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
    }
    selection?.removeAllRanges();
    selection?.addRange(range);
    return range;
  }

  function syncContent() {
    const editor = editorRef.current;
    if (!editor) return;
    try {
      const hasUnstoredImage = Array.from(editor.querySelectorAll("img"))
        .some((image) => !isAllowedArticleImageUrl(image.src));
      if (hasUnstoredImage) {
        throw new Error("This pasted image can't be saved. Remove it and use the image upload button.");
      }
      const serialized = JSON.stringify(articleRichDocumentFromEditorHtml(editor.innerHTML));
      if (serialized.length > 100000) throw new Error("Article content exceeds the 100,000 character limit.");
      onChange(serialized);
      setError("");
      onValidationChange(false);
    } catch (cause) {
      setError(cause instanceof Error && (cause.message.includes("100,000") || cause.message.includes("can't be saved"))
        ? cause.message
        : "Article content is too complex. Remove some formatting or media and try again.");
      onValidationChange(true);
    }
  }

  function runCommand(command: string, value?: string) {
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, value);
    syncContent();
    rememberSelection();
  }

  function insertNode(node: Node, block = false) {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    const range = restoreSelection();
    if (!range) return;
    range.deleteContents();

    if (block) {
      const startElement = range.startContainer instanceof Element
        ? range.startContainer
        : range.startContainer.parentElement;
      const list = startElement?.closest("ul, ol");
      if (list && editor.contains(list)) {
        list.parentNode?.insertBefore(node, list.nextSibling);
        const paragraph = createEmptyParagraph();
        node.parentNode?.insertBefore(paragraph, node.nextSibling);
        range.selectNodeContents(paragraph);
        range.collapse(true);
      } else {
        const textBlock = startElement?.closest("p, h2, h3, h4, blockquote");
        if (textBlock && editor.contains(textBlock)) {
          const beforeRange = document.createRange();
          beforeRange.selectNodeContents(textBlock);
          beforeRange.setEnd(range.startContainer, range.startOffset);
          const afterRange = document.createRange();
          afterRange.selectNodeContents(textBlock);
          afterRange.setStart(range.startContainer, range.startOffset);

          const beforeBlock = textBlock.cloneNode(false) as HTMLElement;
          const afterBlock = textBlock.cloneNode(false) as HTMLElement;
          beforeBlock.append(beforeRange.cloneContents());
          afterBlock.append(afterRange.cloneContents());
          if (!beforeBlock.hasChildNodes()) beforeBlock.appendChild(document.createElement("br"));
          if (!afterBlock.hasChildNodes()) afterBlock.appendChild(document.createElement("br"));

          textBlock.replaceWith(beforeBlock, node, afterBlock);
          range.selectNodeContents(afterBlock);
          range.collapse(true);
        } else {
          range.insertNode(node);
          const paragraph = createEmptyParagraph();
          node.parentNode?.insertBefore(paragraph, node.nextSibling);
          range.selectNodeContents(paragraph);
          range.collapse(true);
        }
      }
    } else {
      range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
    }
    selection?.removeAllRanges();
    selection?.addRange(range);
    savedRangeRef.current = range.cloneRange();
    syncContent();
  }

  function createEmptyParagraph() {
    const paragraph = document.createElement("p");
    paragraph.appendChild(document.createElement("br"));
    return paragraph;
  }

  async function uploadMedia(file: File | undefined, kind: "image" | "video") {
    if (!file) return false;
    setUploading(true);
    setError("");
    try {
      const src = await onUpload(file, kind);
      if (kind === "image") {
        const image = document.createElement("img");
        image.src = src;
        image.alt = file.name.slice(0, 300);
        insertNode(image, true);
      } else {
        const figure = document.createElement("figure");
        const video = document.createElement("video");
        video.src = src;
        video.controls = true;
        video.preload = "metadata";
        video.setAttribute("aria-label", file.name.slice(0, 300));
        figure.appendChild(video);
        insertNode(figure, true);
      }
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `Unable to upload ${kind}.`);
      return false;
    } finally {
      setUploading(false);
    }
  }

  function handlePaste(event: ReactClipboardEvent<HTMLDivElement>) {
    const clipboardFiles = Array.from(event.clipboardData.files);
    const filesFromItems = Array.from(event.clipboardData.items)
      .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);
    const imageFiles = clipboardFiles.some((file) => file.type.startsWith("image/"))
      ? clipboardFiles.filter((file) => file.type.startsWith("image/"))
      : filesFromItems;
    if (!imageFiles.length) return;

    event.preventDefault();
    if (imageFiles.length > 1) {
      setError("Paste one image at a time so it can be uploaded to the newsroom.");
      return;
    }

    rememberSelection();
    void uploadMedia(imageFiles[0], "image");
  }

  function insertVideoEmbed() {
    const entered = window.prompt("Paste a YouTube or Vimeo video link.");
    if (!entered) return;
    const src = normalizeVideoEmbedUrl(entered);
    if (!src) {
      setError("Enter a valid YouTube or Vimeo link.");
      return;
    }
    setError("");
    const figure = document.createElement("figure");
    const iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = "Embedded video";
    iframe.loading = "lazy";
    figure.appendChild(iframe);
    insertNode(figure, true);
  }

  function insertLink() {
    const entered = window.prompt("Paste a link (https://, http://, or mailto:).");
    if (!entered) return;
    let href = entered.trim();
    if (!/^(https?:|mailto:)/i.test(href)) href = `https://${href}`;
    if (!isSafeArticleLink(href)) {
      setError("Enter a valid web or email link.");
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const range = restoreSelection();
    if (!range) return;

    const selectedElement = range.commonAncestorContainer instanceof Element
      ? range.commonAncestorContainer
      : range.commonAncestorContainer.parentElement;
    const existingLink = selectedElement?.closest("a");
    if (existingLink && editor.contains(existingLink)) {
      existingLink.href = href;
    } else {
      if (!range.collapsed && !range.toString().trim()) {
        setError("Select text to link, or place the cursor to insert the URL.");
        return;
      }

      const link = document.createElement("a");
      link.href = href;
      if (range.collapsed) {
        link.textContent = href;
      } else {
        link.appendChild(range.extractContents());
      }
      range.insertNode(link);
      range.setStartAfter(link);
      range.collapse(true);
    }

    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    savedRangeRef.current = range.cloneRange();
    setError("");
    syncContent();
  }

  return (
    <div className="mt-2 overflow-hidden border border-[#d9dfe6] bg-white font-normal text-[#111820] focus-within:border-[#536b8a] focus-within:ring-2 focus-within:ring-[#536b8a]/10">
      <div role="toolbar" aria-label="Text formatting" className="flex flex-wrap gap-1 border-b border-[#e7ebef] bg-[#f7f8fa] p-2">
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("bold")} title="Bold" aria-label="Bold" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><Bold size={16} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("italic")} title="Italic" aria-label="Italic" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><Italic size={16} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("underline")} title="Underline" aria-label="Underline" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><Underline size={16} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("strikeThrough")} title="Strikethrough" aria-label="Strikethrough" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><Strikethrough size={16} /></button>
        <span aria-hidden="true" className="mx-1 w-px bg-[#d9dfe6]" />
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("formatBlock", "h2")} title="Heading" aria-label="Heading" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><Heading2 size={17} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("formatBlock", "blockquote")} title="Quote" aria-label="Quote" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><Quote size={16} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("insertUnorderedList")} title="Bulleted list" aria-label="Bulleted list" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><List size={17} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("insertOrderedList")} title="Numbered list" aria-label="Numbered list" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><ListOrdered size={17} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={insertLink} title="Insert link" aria-label="Insert link" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><Link2 size={16} /></button>
        <span aria-hidden="true" className="mx-1 w-px bg-[#d9dfe6]" />
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => imageInputRef.current?.click()} title="Insert image" aria-label="Insert image" disabled={uploading} className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white disabled:opacity-50"><ImagePlus size={17} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={insertVideoEmbed} title="Embed YouTube or Vimeo video" aria-label="Embed video" className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white"><Video size={17} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => videoInputRef.current?.click()} title="Upload video" aria-label="Upload video" disabled={uploading} className="grid h-9 w-9 place-items-center text-[#344054] hover:bg-white disabled:opacity-50"><UploadCloud size={17} /></button>
        <span aria-hidden="true" className="mx-1 w-px bg-[#d9dfe6]" />
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("undo")} title="Undo" aria-label="Undo" className="grid h-9 w-9 place-items-center text-[#687282] hover:bg-white"><Undo2 size={16} /></button>
        <button type="button" onMouseDown={(event) => { event.preventDefault(); rememberSelection(); }} onClick={() => runCommand("redo")} title="Redo" aria-label="Redo" className="grid h-9 w-9 place-items-center text-[#687282] hover:bg-white"><Redo2 size={16} /></button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="Article content"
        aria-multiline="true"
        aria-required="true"
        onInput={syncContent}
        onPaste={handlePaste}
        onKeyUp={rememberSelection}
        onMouseUp={rememberSelection}
        onBlur={rememberSelection}
        dangerouslySetInnerHTML={initialMarkup}
        className="rich-article-editor min-h-[360px] px-4 py-4 text-sm leading-7 text-[#111820] outline-none sm:px-5"
      />
      <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(event) => {
        void uploadMedia(event.target.files?.[0], "image");
        event.target.value = "";
      }} />
      <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="sr-only" onChange={(event) => {
        void uploadMedia(event.target.files?.[0], "video");
        event.target.value = "";
      }} />

      <div className="flex flex-col gap-1 border-t border-[#edf0f3] bg-[#fbfcfd] px-3 py-2 text-[10px] text-[#8993a0] sm:flex-row sm:justify-between">
        <span>Use the image button or paste an image file to upload it for readers.</span>
        <span>Images up to 8 MB · Videos up to 50 MB (MP4, WebM, MOV)</span>
      </div>
      {uploading && <p role="status" className="border-t border-[#edf0f3] px-3 py-2 text-xs text-[#536b8a]">Uploading media…</p>}
      {error && <p role="alert" className="border-t border-red-100 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
    </div>
  );
}
