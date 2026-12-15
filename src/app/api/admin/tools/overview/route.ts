import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

type DailyStat = { _id: string; views: number };

export async function GET() {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = await getDb();
    const from = new Date();
    from.setUTCDate(from.getUTCDate() - 6);
    const fromDate = from.toISOString().slice(0, 10);
    const [articles, subscribers, pendingComments, daily, topStories, activity] = await Promise.all([
      db.collection("articles").aggregate([
        { $group: { _id: null, total: { $sum: 1 }, published: { $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] } }, drafts: { $sum: { $cond: [{ $eq: ["$status", "draft"] }, 1, 0] } }, scheduled: { $sum: { $cond: [{ $eq: ["$status", "scheduled"] }, 1, 0] } }, views: { $sum: { $ifNull: ["$views", 0] } } } },
      ]).toArray(),
      db.collection("subscribers").countDocuments({ status: "active" }),
      db.collection("comments").countDocuments({ status: "pending" }),
      db.collection("dailyStats").aggregate<DailyStat>([
        { $match: { date: { $gte: fromDate } } },
        { $group: { _id: "$date", views: { $sum: { $ifNull: ["$views", 1] } } } },
        { $sort: { _id: 1 } },
      ]).toArray(),
      db.collection("dailyStats").aggregate<{ _id: ObjectId; views: number }>([
        { $match: { date: { $gte: fromDate } } },
        { $group: { _id: "$articleId", views: { $sum: { $ifNull: ["$views", 1] } } } },
        { $sort: { views: -1 } },
        { $limit: 5 },
      ]).toArray(),
      db.collection("activityLogs").find({}).sort({ createdAt: -1 }).limit(12).toArray(),
    ]);

    const popularIds = topStories.map((item) => item._id);
    const popularArticles = popularIds.length
      ? await db.collection("articles").find({ _id: { $in: popularIds } }, { projection: { title: 1, slug: 1 } }).toArray()
      : [];
    const articleById = new Map(popularArticles.map((article) => [article._id.toString(), article]));

    return NextResponse.json({
      articles: articles[0] || { total: 0, published: 0, drafts: 0, scheduled: 0, views: 0 },
      subscribers,
      pendingComments,
      daily,
      topStories: topStories.flatMap((item) => {
        const article = articleById.get(item._id.toString());
        return article ? [{ _id: article._id.toString(), title: article.title, slug: article.slug, views: item.views }] : [];
      }),
      activity: activity.map(({ _id, ...entry }) => ({ id: _id.toString(), ...entry })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin tools overview failed:", error);
    return NextResponse.json({ error: "Unable to load editorial tools overview." }, { status: 503 });
  }
}
