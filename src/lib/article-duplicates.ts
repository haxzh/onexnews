import type { Collection, Document, Filter, ObjectId } from "mongodb";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function findRecentArticleTitleDuplicate(
  collection: Collection,
  title: string,
  exceptId?: ObjectId,
) {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const filter: Filter<Document> = {
    title: { $regex: `^${escapeRegex(title.trim())}$`, $options: "i" },
    status: { $in: ["published", "scheduled"] },
    $or: [{ publishedAt: { $gte: cutoff } }, { createdAt: { $gte: cutoff } }],
  };
  if (exceptId) filter._id = { $ne: exceptId };
  return collection.findOne(filter, { projection: { _id: 1 } });
}
