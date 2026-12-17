"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { EDUCATION_PROGRAMS, findEducationProgram, isEducationProgramTag } from "@/lib/education-programs";
import { ARTICLE_CATEGORIES } from "@/lib/article-categories";
import { getArticleContentText } from "@/lib/article-rich-content";
import { getArticleCoverImageAlt, getArticleCoverImageUrl, getOptimizedArticleImageUrl, type ArticleCoverValue } from "@/lib/article-cover";
import RichArticleEditor from "@/components/admin/rich-article-editor";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  LoaderCircle,
  Save,
  Send,
  UploadCloud,
  X,
} from "lucide-react";

type Article = {
  _id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  primaryCategory?: string;
  secondaryCategories?: string[];
  categories?: string[];
  coverImage: ArticleCoverValue;
  coverImageAlt?: string;
  coverImageCaption?: string;
  coverImageCredit?: string;
  author: string;
  tags: string[];
  status: "draft" | "published";
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
};

type ArticleForm = Omit<Article, "categories" | "coverImage"> & { categories: string[]; coverImage: string; coverImageAlt: string; coverImageCaption: string; coverImageCredit: string };

const empty: ArticleForm = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  category: "Latest News",
  categories: ["Latest News"],
  coverImage: "",
  coverImageAlt: "",
  coverImageCaption: "",
  coverImageCredit: "",
  author: "ONEXNEWS Desk",
  tags: [],
  status: "draft",
  featured: false,
  seoTitle: "",
  seoDescription: "",
};

const inputClass = "admin-control mt-2 h-11 w-full px-3 text-sm outline-none transition";
const textAreaClass = "admin-control mt-2 w-full p-3 text-sm leading-6 outline-none transition";

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function ArticleEditor({
  initial,
  publishedNotice = false,
}: {
  initial?: Article;
  publishedNotice?: boolean;
}) {
  const router = useRouter();
  const initialPrimaryCategory = initial?.primaryCategory || initial?.category || empty.category;
  const legacySecondaryCategories = (initial?.categories || [])
    .filter((category) => typeof category === "string" && category.toLowerCase() !== initialPrimaryCategory.toLowerCase());
  const initialCategories = initial
    ? [
        initialPrimaryCategory,
        ...(initial.secondaryCategories || (initial.primaryCategory ? [] : legacySecondaryCategories)),
      ].filter((category, index, list) => list.findIndex((item) => item.toLowerCase() === category.toLowerCase()) === index)
    : [empty.category];
  const [form, setForm] = useState<ArticleForm>(() => ({
    ...empty,
    ...initial,
    coverImage: getArticleCoverImageUrl(initial?.coverImage),
    coverImageAlt: initial ? getArticleCoverImageAlt(initial.coverImage, initial.coverImageAlt) : "",
    category: initialCategories[0],
    primaryCategory: initialCategories[0],
    secondaryCategories: initialCategories.slice(1),
    categories: initialCategories,
  }));
  const [educationProgram, setEducationProgram] = useState(() =>
    initialCategories.includes("Education") ? findEducationProgram(initial?.tags) || "" : ""
  );
  const [tags, setTags] = useState(() =>
    (initial?.tags || [])
      .filter((tag) => !(initialCategories.includes("Education") && isEducationProgramTag(tag)))
      .join(", ")
  );
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [contentEditorInvalid, setContentEditorInvalid] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<"draft" | "published" | null>(
    publishedNotice ? "published" : null,
  );

  function update<K extends keyof ArticleForm>(key: K, value: ArticleForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateCategorySelection(category: string, selected: boolean) {
    setError("");
    setForm((current) => {
      const nextCategories = selected
        ? Array.from(new Set([...current.categories, category]))
        : current.categories.filter((item) => item !== category);
      if (!nextCategories.length) nextCategories.push("Latest News");
      let primaryCategory = current.category || current.primaryCategory || "Latest News";
      if (!nextCategories.includes(primaryCategory)) {
        primaryCategory = nextCategories[0];
      }
      const orderedCategories = [
        primaryCategory,
        ...nextCategories.filter((item) => item !== primaryCategory),
      ];
      return {
        ...current,
        category: orderedCategories[0],
        primaryCategory: orderedCategories[0],
        secondaryCategories: orderedCategories.slice(1),
        categories: orderedCategories,
      };
    });

    if (category === "Education") {
      if (selected) {
        const currentTags = tags.split(",").map((tag) => tag.trim()).filter(Boolean);
        setEducationProgram(findEducationProgram(currentTags) || "");
        setTags(currentTags.filter((tag) => !isEducationProgramTag(tag)).join(", "));
      } else {
        setEducationProgram("");
      }
    }
  }

  function setPrimaryCategory(category: string) {
    setError("");
    setForm((current) => {
      const otherCategories = current.categories.filter((item) => item !== category);
      const nextCategories = [category, ...otherCategories];
      return {
        ...current,
        category,
        primaryCategory: category,
        secondaryCategories: nextCategories.slice(1),
        categories: nextCategories,
      };
    });
  }

  function selectAllCategories() {
    setError("");
    const currentTags = tags.split(",").map((tag) => tag.trim()).filter(Boolean);
    setEducationProgram(findEducationProgram(currentTags) || "");
    setTags(currentTags.filter((tag) => !isEducationProgramTag(tag)).join(", "));
    setForm((current) => {
      const currentPrimary = current.primaryCategory || current.category;
      const primaryCategory = ARTICLE_CATEGORIES.find((category) => category === currentPrimary) || "Latest News";
      const nextCategories = [primaryCategory, ...ARTICLE_CATEGORIES.filter((category) => category !== primaryCategory)];
      return {
        ...current,
        category: primaryCategory,
        primaryCategory,
        secondaryCategories: nextCategories.slice(1),
        categories: nextCategories,
      };
    });
  }

  function selectPrimaryOnly() {
    setError("");
    setForm((current) => {
      const primaryCategory = current.primaryCategory || current.category || "Latest News";
      return {
        ...current,
        category: primaryCategory,
        primaryCategory,
        secondaryCategories: [],
        categories: [primaryCategory],
      };
    });
    if (form.categories.includes("Education")) setEducationProgram("");
  }

  async function uploadMedia(file: File, kind: "image" | "video") {
    const data = new FormData();
    data.append("file", file);
    data.append("kind", kind);
    const response = await fetch("/api/admin/upload", { method: "POST", body: data });
    const result = await response.json() as { url?: unknown; error?: unknown };
    if (!response.ok) {
      throw new Error(typeof result.error === "string" ? result.error : `${kind === "image" ? "Image" : "Video"} upload failed.`);
    }
    if (typeof result.url !== "string") throw new Error("Media upload did not return a URL.");
    return result.url;
  }

  async function uploadCover(file?: File) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      update("coverImage", await uploadMedia(file, "image"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function uploadInlineMedia(file: File, kind: "image" | "video") {
    setUploading(true);
    try {
      return await uploadMedia(file, kind);
    } finally {
      setUploading(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess(null);
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status = submitter?.value === "published"
      ? "published"
      : submitter?.value === "draft"
        ? "draft"
        : form.status;
    if (contentEditorInvalid) {
      setError("Fix the article content issue before saving.");
      return;
    }
    if (getArticleContentText(form.content).trim().length < 30) {
      setError("Article content must include at least 30 characters.");
      return;
    }
    if (status !== "draft") {
      if (form.title.trim().length < 12) {
        setError("Published headlines must be at least 12 characters.");
        return;
      }
      if (getArticleContentText(form.content).trim().length < 200) {
        setError("Published stories must contain at least 200 characters.");
        return;
      }
      if (!form.coverImage || form.coverImageAlt.trim().length < 5) {
        setError("Add a cover image and meaningful alt text before publishing.");
        return;
      }
    }
    const articleTags = tags.split(",").map((tag) => tag.trim()).filter(Boolean)
      .filter((tag) => !(form.categories.includes("Education") && isEducationProgramTag(tag)));
    if (form.categories.includes("Education") && educationProgram) articleTags.push(educationProgram);
    if (articleTags.length > 8) {
      setError("Choose no more than 8 tags.");
      return;
    }
    setBusy(true);

    const payload = {
      ...form,
      status,
      tags: articleTags,
      category: form.categories[0],
      primaryCategory: form.categories[0],
      secondaryCategories: form.categories.slice(1),
      categories: form.categories,
    };

    try {
      const url = form._id ? `/api/admin/articles/${form._id}` : "/api/admin/articles";
      const response = await fetch(url, {
        method: form._id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save article.");
      setSuccess(status === "published" ? "published" : "draft");
      if (!form._id) {
        router.replace(`/admin/articles/${result.id}${status === "published" ? "?published=1" : ""}`);
      }
      else router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save article.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="admin-article-editor">
      <div className="mb-7 flex flex-col justify-between gap-5 border-b border-[#dfe3e8] pb-7 sm:flex-row sm:items-end">
        <div>
          <Link href="/admin/articles" className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-[#687282] transition hover:text-[#09234b]">
            <ArrowLeft size={14} /> Back to articles
          </Link>
          <p className="mb-1 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Editorial workspace</p>
          <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820]">
            {form._id ? "Edit story" : "Write a new story"}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            name="status"
            value="draft"
            disabled={busy || uploading}
            className="inline-flex items-center gap-2 border border-[#cfd6df] bg-white px-4 py-3 text-xs font-bold text-[#344054] transition hover:border-[#536b8a] disabled:opacity-50"
          >
            <Save size={14} /> Save draft
          </button>
          <button
            disabled={busy || uploading}
            type="submit"
            name="status"
            value="published"
            className="inline-flex items-center gap-2 bg-[#09234b] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#173c6c] disabled:opacity-50"
          >
            <Send size={14} /> {busy ? "Saving..." : "Publish story"}
          </button>
        </div>
      </div>

      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {success && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 top-20 z-[100] mx-auto flex max-w-lg items-start gap-3 border border-emerald-200 bg-white p-4 text-emerald-950 shadow-xl sm:left-auto sm:right-6 sm:inset-x-auto"
        >
          <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">
              {success === "published" ? "Story published successfully." : "Draft saved successfully."}
            </p>
            {success === "published" && (
              <Link
                href={`/article/${encodeURIComponent(form.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
              >
                View published story <ExternalLink size={13} aria-hidden="true" />
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSuccess(null)}
            aria-label="Dismiss notification"
            className="rounded p-1 text-emerald-800 hover:bg-emerald-50"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <section className="border border-[#e1e5ea] bg-white p-5 sm:p-7">
            <div className="mb-6 border-b border-[#edf0f3] pb-4">
              <p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#687282]">Story content</p>
              <h3 className="mt-1 font-serif text-xl font-bold text-[#111820]">Start with the details</h3>
            </div>

            <label className="block text-xs font-bold text-[#344054]">
              Article headline
              <input
                required
                minLength={1}
                maxLength={120}
                value={form.title}
                onChange={(event) => {
                  const title = event.target.value;
                  setForm((current) => ({ ...current, title, slug: current._id ? current.slug : slugify(title) }));
                }}
                placeholder="Write a clear, compelling headline"
                className={`${inputClass} h-14 text-lg font-semibold`}
              />
            </label>

            <label className="mt-5 block text-xs font-bold text-[#344054]">
              URL slug
              <input required value={form.slug} onChange={(event) => update("slug", slugify(event.target.value))} className={inputClass} placeholder="your-article-url" />
            </label>

            <label className="mt-5 block text-xs font-bold text-[#344054]">
              Short summary
              <textarea
                value={form.excerpt}
                onChange={(event) => update("excerpt", event.target.value)}
                maxLength={200}
                rows={3}
                placeholder="A short introduction for article cards and search results..."
                className={textAreaClass}
              />
              <span className="mt-1 block text-right text-[10px] font-normal text-[#8993a0]">{form.excerpt.length}/200 · Leave blank to generate from the story</span>
            </label>

            <div className="mt-5 block text-xs font-bold text-[#344054]">
              Article content
              <RichArticleEditor
                content={form.content}
                onChange={(content) => update("content", content)}
                onUpload={uploadInlineMedia}
                onValidationChange={setContentEditorInvalid}
              />
              <span className="mt-2 block text-[10px] font-normal text-[#8993a0]">
                {getArticleContentText(form.content).trim().length} characters · 200 required to publish.
              </span>
            </div>
          </section>

          <section className="border border-[#e1e5ea] bg-white p-5 sm:p-7">
            <div className="mb-5">
              <p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#687282]">Search appearance</p>
              <h3 className="mt-1 font-serif text-xl font-bold text-[#111820]">SEO preview details</h3>
            </div>
            <label className="block text-xs font-bold text-[#344054]">
              SEO title
              <input value={form.seoTitle} onChange={(event) => update("seoTitle", event.target.value)} maxLength={70} className={inputClass} placeholder="Leave blank to use article headline" />
            </label>
            <label className="mt-4 block text-xs font-bold text-[#344054]">
              SEO description
              <textarea value={form.seoDescription} onChange={(event) => update("seoDescription", event.target.value)} maxLength={170} rows={2} className={textAreaClass} placeholder="A concise search description" />
            </label>
          </section>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-[92px]">
          <section className="border border-[#e1e5ea] bg-white p-5">
            <div className="mb-5 border-b border-[#edf0f3] pb-4">
              <p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#687282]">Publishing</p>
              <h3 className="mt-1 font-serif text-lg font-bold text-[#111820]">Story settings</h3>
            </div>
            <fieldset>
              <legend className="text-xs font-bold text-[#344054]">Categories</legend>
              <p className="mt-1 text-[10px] font-normal text-[#8993a0]">Select any categories, then choose which selected category is primary.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={selectAllCategories}
                  className="border border-[#cfd6df] px-2.5 py-1.5 text-[10px] font-bold text-[#344054] transition hover:border-[#536b8a] hover:text-[#09234b]"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={selectPrimaryOnly}
                  className="border border-[#cfd6df] px-2.5 py-1.5 text-[10px] font-bold text-[#344054] transition hover:border-[#536b8a] hover:text-[#09234b]"
                >
                  Primary only
                </button>
              </div>
              <div className="mt-3 grid gap-2">
                {ARTICLE_CATEGORIES.map((category) => {
                  const checked = form.categories.includes(category);
                  const isPrimary = form.primaryCategory === category || (!form.primaryCategory && form.category === category);
                  const label = category === "Real State" ? "Real Estate" : category;
                  return (
                    <div
                      key={category}
                      className={`flex min-h-11 items-center gap-2 border px-2 text-[10px] font-semibold transition ${
                        checked
                          ? "border-[#9db0ca] bg-[#f5f8fc] text-[#09234b]"
                          : "border-[#d9dfe6] bg-white text-[#344054]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => updateCategorySelection(category, event.target.checked)}
                        className="h-4 w-4 shrink-0 accent-[#09234b]"
                        aria-label={`${checked ? "Remove" : "Add"} ${label}`}
                      />
                      <span className="min-w-0 flex-1">{label}</span>
                      {checked && (
                        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[9px] font-bold uppercase tracking-[.08em] text-[#536b8a]">
                          <input
                            type="radio"
                            name="primary-category"
                            checked={isPrimary}
                            onChange={() => setPrimaryCategory(category)}
                            className="h-3.5 w-3.5 accent-[#09234b]"
                            aria-label={`Make ${label} primary`}
                          />
                          {isPrimary ? "Primary" : "Set primary"}
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
            {form.categories.includes("Education") && (
              <label className="mt-4 block text-xs font-bold text-[#344054]">
                Education program
                <select value={educationProgram} onChange={(event) => setEducationProgram(event.target.value)} className={inputClass}>
                  <option value="">General Education</option>
                  {EDUCATION_PROGRAMS.map((program) => <option key={program} value={program}>{program}</option>)}
                </select>
                <span className="mt-1 block text-[10px] font-normal text-[#8993a0]">
                  Choose a program to list this story in its Education submenu.
                </span>
              </label>
            )}
            <label className="mt-4 block text-xs font-bold text-[#344054]">
              Author
              <input value={form.author} onChange={(event) => update("author", event.target.value)} className={inputClass} />
            </label>
            <label className="mt-4 block text-xs font-bold text-[#344054]">
              Tags
              <input value={tags} onChange={(event) => setTags(event.target.value)} className={inputClass} placeholder="AI, Real State, innovation" />
              <span className="mt-1 block text-[10px] font-normal text-[#8993a0]">Separate tags with commas; up to 8 tags are saved.</span>
            </label>
            <label className="mt-5 flex items-center gap-3 border-t border-[#edf0f3] pt-4 text-xs font-semibold text-[#344054]">
              <input type="checkbox" checked={form.featured} onChange={(event) => update("featured", event.target.checked)} className="h-4 w-4 accent-[#09234b]" />
              Feature on homepage
            </label>
            <div className="mt-4 flex items-center justify-between bg-[#f5f7f9] px-3 py-3 text-xs text-[#687282]">
              Current status
              <span className="font-bold capitalize text-[#111820]">{form.status}</span>
            </div>
          </section>

          <section className="border border-[#e1e5ea] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[.16em] text-[#687282]">Media</p>
                <h3 className="mt-1 font-serif text-lg font-bold text-[#111820]">Cover image</h3>
              </div>
              <ImagePlus size={18} className="text-[#536b8a]" />
            </div>

            {form.coverImage ? (
              <div className="relative mt-4 aspect-[16/9] overflow-hidden bg-[#f1f3f6]">
                <Image src={getOptimizedArticleImageUrl(form.coverImage, 800)} alt="Article cover preview" fill unoptimized className="object-contain" />
                <button
                  type="button"
                  onClick={() => update("coverImage", "")}
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center bg-white text-[#9b4141] shadow"
                  aria-label="Remove cover image"
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <label className="mt-4 flex aspect-[16/9] cursor-pointer flex-col items-center justify-center border border-dashed border-[#cbd3dc] bg-[#f7f8fa] text-center transition hover:border-[#536b8a]">
                <UploadCloud size={25} className="text-[#536b8a]" />
                <span className="mt-2 text-xs font-bold text-[#344054]">Upload cover photo</span>
                <span className="mt-1 text-[10px] text-[#8993a0]">Hero fit: 2400 × 945 px (2.54:1) · JPG, PNG or WebP · max 8 MB</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploading} onChange={(event) => uploadCover(event.target.files?.[0])} />
              </label>
            )}

            {uploading && <p className="mt-3 flex items-center gap-2 text-xs text-[#536b8a]"><LoaderCircle className="animate-spin" size={14} /> Uploading image...</p>}
            <label className="mt-4 block text-xs font-bold text-[#344054]">
              Or paste image URL
              <input value={form.coverImage} onChange={(event) => update("coverImage", event.target.value)} className={inputClass} placeholder="https://..." />
            </label>
            <label className="mt-4 block text-xs font-bold text-[#344054]">
              Image alt text
              <input value={form.coverImageAlt} onChange={(event) => update("coverImageAlt", event.target.value)} maxLength={300} className={inputClass} placeholder="Describe the important visual details" />
            </label>
            <label className="mt-4 block text-xs font-bold text-[#344054]">
              Image caption
              <input value={form.coverImageCaption} onChange={(event) => update("coverImageCaption", event.target.value)} maxLength={240} className={inputClass} placeholder="Optional caption" />
            </label>
            <label className="mt-4 block text-xs font-bold text-[#344054]">
              Image credit
              <input value={form.coverImageCredit} onChange={(event) => update("coverImageCredit", event.target.value)} maxLength={120} className={inputClass} placeholder="Optional photographer or source" />
            </label>
          </section>

          <button
            disabled={busy || uploading}
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 bg-[#09234b] text-sm font-bold text-white transition hover:bg-[#173c6c] disabled:opacity-50"
          >
            <Save size={16} /> {busy ? "Saving article..." : "Save article"}
          </button>
        </aside>
      </div>
    </form>
  );
}
