import type { Db, Document, ObjectId } from "mongodb";
import { getAdminSession } from "@/lib/admin-auth";

type RevisionGlobal = typeof globalThis & {
  onexArticleRevisionIndexes?: Promise<void>;
};

const globalForIndexes = globalThis as RevisionGlobal;

export async function ensureArticleRevisionIndexes(db: Db) {
  let indexPromise = globalForIndexes.onexArticleRevisionIndexes;
  if (!indexPromise) {
    indexPromise = db.collection("articleRevisions").createIndex(
      { articleId: 1, createdAt: -1 },
      { name: "article_revisions_history" },
    ).then(() => undefined);
    globalForIndexes.onexArticleRevisionIndexes = indexPromise;
  }

  try {
    await indexPromise;
  } catch (error) {
    if (globalForIndexes.onexArticleRevisionIndexes === indexPromise) {
      globalForIndexes.onexArticleRevisionIndexes = undefined;
    }
    throw error;
  }
}

export async function createArticleRevision(
  db: Db,
  articleId: ObjectId,
  snapshot: Document,
  reason: "edit" | "schedule" | "restore",
) {
  await ensureArticleRevisionIndexes(db);
  const session = await getAdminSession();
  await db.collection("articleRevisions").insertOne({
    articleId,
    snapshot,
    reason,
    changedBy: session?.email || "unknown",
    createdAt: new Date(),
  });
}
