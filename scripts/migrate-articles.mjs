import { connectToDatabase, isApplyRequested } from "./lib/migration-db.mjs";

function getArticleText(content) {
  if (typeof content !== "string") return "";
  try {
    const document = JSON.parse(content);
    if (document?.version === 1 && Array.isArray(document.blocks)) {
      return document.blocks.map((block) => {
        if (block.type === "video") return block.title || "";
        if (block.type === "horizontalRule") return "";
        const groups = block.type === "list" ? block.items : [block.children];
        return (groups || []).map((group) => (group || [])
          .map((item) => item.type === "text" ? item.text : item.alt || "")
          .join("")).join(" ");
      }).join(" ");
    }
  } catch {
    return content.replace(/<[^>]*>/g, " ");
  }
  return content.replace(/<[^>]*>/g, " ");
}

function makeExcerpt(content) {
  const text = getArticleText(content).replace(/\s+/g, " ").trim();
  const sentences = text.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [];
  let excerpt = "";
  for (const sentence of sentences) {
    const next = `${excerpt}${excerpt ? " " : ""}${sentence.trim()}`;
    if (next.length > 200) break;
    excerpt = next;
    if (excerpt.length >= 160) break;
  }
  return excerpt;
}

function calculateReadTime(content) {
  const words = getArticleText(content).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function validImageUrl(value) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function buildUpdate(article) {
  const legacyCategories = Array.isArray(article.categories)
    ? article.categories.filter((category) => typeof category === "string" && category.trim())
    : [];
  const primaryCategory = [
    article.primaryCategory,
    article.category,
    legacyCategories[0],
  ].find((category) => typeof category === "string" && category.trim()) || "Latest News";
  const secondarySource = Array.isArray(article.secondaryCategories)
    ? article.secondaryCategories
    : legacyCategories.filter((category) => category.toLowerCase() !== primaryCategory.toLowerCase());
  const secondaryCategories = [...new Set(secondarySource.filter((category) => (
    typeof category === "string" && category.trim() && category.toLowerCase() !== primaryCategory.toLowerCase()
  )))].slice(0, 2);
  const set = {};

  if (article.primaryCategory !== primaryCategory) set.primaryCategory = primaryCategory;
  if (article.category !== primaryCategory) set.category = primaryCategory;
  if (JSON.stringify(article.secondaryCategories || []) !== JSON.stringify(secondaryCategories)) {
    set.secondaryCategories = secondaryCategories;
  }
  if (typeof article.coverImage === "string" && validImageUrl(article.coverImage)) {
    set.coverImage = {
      url: article.coverImage,
      alt: typeof article.coverImageAlt === "string" ? article.coverImageAlt : "",
      ...(typeof article.coverImageCaption === "string" && article.coverImageCaption ? { caption: article.coverImageCaption } : {}),
      ...(typeof article.coverImageCredit === "string" && article.coverImageCredit ? { credit: article.coverImageCredit } : {}),
    };
  }
  if (typeof article.excerpt !== "string" || !article.excerpt.trim()) {
    const excerpt = makeExcerpt(article.content);
    if (excerpt) set.excerpt = excerpt;
  }
  if (!Number.isInteger(article.readTimeMinutes) || article.readTimeMinutes < 1) {
    set.readTimeMinutes = calculateReadTime(article.content);
  }
  return set;
}

async function main() {
  const apply = isApplyRequested();
  const { client, db } = await connectToDatabase();
  try {
    const collection = db.collection("articles");
    const cursor = collection.find({}, {
      projection: {
        category: 1,
        categories: 1,
        primaryCategory: 1,
        secondaryCategories: 1,
        coverImage: 1,
        coverImageAlt: 1,
        coverImageCaption: 1,
        coverImageCredit: 1,
        excerpt: 1,
        content: 1,
        readTimeMinutes: 1,
      },
    });
    let scanned = 0;
    let changed = 0;

    for await (const article of cursor) {
      scanned += 1;
      const update = buildUpdate(article);
      if (!Object.keys(update).length) continue;
      changed += 1;
      if (apply) await collection.updateOne({ _id: article._id }, { $set: update });
    }

    console.log(`${apply ? "Applied" : "Dry run"}: scanned ${scanned} articles; ${changed} require migration.`);
    if (!apply) console.log("No data was changed. Run with --apply after reviewing a database backup.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Article migration failed:", error);
  process.exitCode = 1;
});
