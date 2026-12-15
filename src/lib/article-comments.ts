import type { Db } from "mongodb";

type CommentIndexesGlobal = typeof globalThis & {
  onexCommentIndexes?: Promise<void>;
};

const globalForIndexes = globalThis as CommentIndexesGlobal;

export async function ensureCommentIndexes(db: Db) {
  let indexPromise = globalForIndexes.onexCommentIndexes;
  if (!indexPromise) {
    indexPromise = Promise.all([
      db.collection("comments").createIndex(
        { articleId: 1, status: 1, createdAt: -1 },
        { name: "comments_article_moderation_date" },
      ),
      db.collection("comments").createIndex(
        { status: 1, createdAt: -1 },
        { name: "comments_moderation_date" },
      ),
    ]).then(() => undefined);
    globalForIndexes.onexCommentIndexes = indexPromise;
  }

  try {
    await indexPromise;
  } catch (error) {
    if (globalForIndexes.onexCommentIndexes === indexPromise) {
      globalForIndexes.onexCommentIndexes = undefined;
    }
    throw error;
  }
}
