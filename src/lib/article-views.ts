import type { Db, ObjectId } from "mongodb";

export async function recordArticleView(db: Db, articleId: ObjectId) {
  const date = new Date().toISOString().slice(0, 10);
  await Promise.all([
    db.collection("articles").updateOne({ _id: articleId }, { $inc: { views: 1 } }),
    db.collection("dailyStats").updateOne(
      { articleId, date },
      {
        $inc: { views: 1 },
        $setOnInsert: { articleId, date },
      },
      { upsert: true },
    ),
  ]);
}
