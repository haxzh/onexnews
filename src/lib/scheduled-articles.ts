import type { Db } from "mongodb";

type ScheduleIndexGlobal = typeof globalThis & {
  onexScheduledArticleIndex?: Promise<void>;
};

const globalForIndex = globalThis as ScheduleIndexGlobal;

export async function ensureScheduledArticleIndex(db: Db) {
  let indexPromise = globalForIndex.onexScheduledArticleIndex;
  if (!indexPromise) {
    indexPromise = db.collection("articles").createIndex(
      { status: 1, scheduledAt: 1 },
      { name: "articles_scheduled_publication" },
    ).then(() => undefined);
    globalForIndex.onexScheduledArticleIndex = indexPromise;
  }

  try {
    await indexPromise;
  } catch (error) {
    if (globalForIndex.onexScheduledArticleIndex === indexPromise) {
      globalForIndex.onexScheduledArticleIndex = undefined;
    }
    throw error;
  }
}
