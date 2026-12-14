import type { Db, ObjectId } from "mongodb";

type IndexGlobal = typeof globalThis & {
  onexArticleEngagementIndexes?: Promise<void>;
};

const globalForIndexes = globalThis as IndexGlobal;

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export async function ensureArticleEngagementIndexes(db: Db) {
  let indexPromise = globalForIndexes.onexArticleEngagementIndexes;
  if (!indexPromise) {
    indexPromise = Promise.all([
      db.collection("dailyStats").createIndex(
        { articleId: 1, date: 1, visitorHash: 1 },
        {
          unique: true,
          name: "daily_article_visitor_unique",
          partialFilterExpression: { visitorHash: { $type: "string" } },
        },
      ),
      db.collection("articleEngagements").createIndex(
        { articleId: 1, visitorHash: 1, action: 1 },
        { unique: true, name: "engagement_article_visitor_action_unique" },
      ),
      db.collection("articleEngagements").createIndex(
        { articleId: 1, action: 1 },
        { name: "engagement_article_action" },
      ),
    ]).then(() => undefined);
    globalForIndexes.onexArticleEngagementIndexes = indexPromise;
  }

  try {
    await indexPromise;
  } catch (error) {
    if (globalForIndexes.onexArticleEngagementIndexes === indexPromise) {
      globalForIndexes.onexArticleEngagementIndexes = undefined;
    }
    throw error;
  }
}

export async function recordArticleView(db: Db, articleId: ObjectId, visitorHash: string) {
  await ensureArticleEngagementIndexes(db);

  const date = new Date().toISOString().slice(0, 10);
  let firstView = false;
  try {
    const result = await db.collection("dailyStats").updateOne(
      { articleId, date, visitorHash },
      {
        $setOnInsert: { articleId, date, visitorHash, views: 1 },
      },
      { upsert: true },
    );
    firstView = result.upsertedCount === 1;
  } catch (error) {
    if (isDuplicateKeyError(error)) return false;
    throw error;
  }
  if (!firstView) return false;

  await db.collection("articles").updateOne({ _id: articleId }, { $inc: { views: 1 } });
  return true;
}
