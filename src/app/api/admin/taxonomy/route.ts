import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { isAdminRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { recordAdminActivity } from "@/lib/admin-activity";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
import { isSameOrigin } from "@/lib/request-origin";

type TaxonomyKind = "category" | "author" | "tag";
const taxonomyInput = z.object({
  type: z.enum(["category", "author", "tag"]),
  from: z.string().trim().min(1).max(80),
  to: z.string().trim().min(1).max(80),
}).strict();

export async function GET() {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const db = await getDb();
    const collection = db.collection("articles");
    const [categories, authors, tags] = await Promise.all([
      collection.aggregate<{ _id: string; count: number }>([
        {
          $project: {
            categoryNames: {
              $setUnion: [
                { $cond: [{ $isArray: "$secondaryCategories" }, "$secondaryCategories", []] },
                ["$category"],
              ],
            },
          },
        },
        { $unwind: "$categoryNames" },
        { $group: { _id: "$categoryNames", count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]).toArray(),
      collection.aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$author", count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]).toArray(),
      collection.aggregate<{ _id: string; count: number }>([
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $limit: 1000 },
      ]).toArray(),
    ]);
    return NextResponse.json({ categories, authors, tags }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Article taxonomy lookup failed:", error);
    return NextResponse.json({ error: "Unable to load categories, authors, and tags." }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Taxonomy requests must come from this site." }, { status: 403 });
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }
  const parsed = taxonomyInput.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid taxonomy update." }, { status: 400 });
  if (parsed.data.from === parsed.data.to) return NextResponse.json({ error: "Choose a different name." }, { status: 400 });
  const maximumNameLength = parsed.data.type === "tag" ? 30 : parsed.data.type === "category" ? 40 : 80;
  if (parsed.data.to.length > maximumNameLength) {
    return NextResponse.json({ error: `${parsed.data.type} names must be ${maximumNameLength} characters or fewer.` }, { status: 400 });
  }

  const fields: Record<TaxonomyKind, string> = {
    category: "category",
    author: "author",
    tag: "tags",
  };

  try {
    const db = await getDb();
    const collection = db.collection("articles");
    const field = fields[parsed.data.type];
    const duplicateFilter = parsed.data.type === "category"
      ? { $or: [{ category: parsed.data.to }, { primaryCategory: parsed.data.to }, { secondaryCategories: parsed.data.to }] }
      : { [field]: parsed.data.to };
    const existing = await collection.countDocuments(duplicateFilter);
    if (existing) return NextResponse.json({ error: `“${parsed.data.to}” is already in use.` }, { status: 409 });

    let updated = 0;
    if (parsed.data.type === "tag") {
      const affected = await collection.find({ tags: parsed.data.from }, { projection: { _id: 1, tags: 1 } }).toArray();
      if (!affected.length) return NextResponse.json({ error: "No articles use this tag." }, { status: 404 });
      const operations = affected.map((article) => {
        const tags = [...new Set((article.tags || []).map((tag: string) => tag === parsed.data.from ? parsed.data.to : tag))];
        return { updateOne: { filter: { _id: article._id }, update: { $set: { tags, updatedAt: new Date() } } } };
      });
      const result = await collection.bulkWrite(operations);
      updated = result.modifiedCount;
    } else if (parsed.data.type === "category") {
      const affected = await collection.find<{
        _id: ObjectId;
        category: string;
        primaryCategory?: string;
        secondaryCategories?: string[];
        categories?: string[];
      }>(
        { $or: [{ category: parsed.data.from }, { primaryCategory: parsed.data.from }, { secondaryCategories: parsed.data.from }] },
        { projection: { _id: 1, category: 1, primaryCategory: 1, secondaryCategories: 1, categories: 1 } },
      ).toArray();
      if (!affected.length) return NextResponse.json({ error: "No articles use this category." }, { status: 404 });
      const operations = affected.map((article) => {
        const categories = Array.from(new Set(
          (article.categories?.length ? article.categories : [article.category])
            .map((category) => category === parsed.data.from ? parsed.data.to : category),
        ));
        const secondaryCategories = (article.secondaryCategories || [])
          .map((category) => category === parsed.data.from ? parsed.data.to : category);
        return {
          updateOne: {
            filter: { _id: article._id },
            update: {
              $set: {
                category: article.category === parsed.data.from ? parsed.data.to : article.category,
                primaryCategory: article.primaryCategory === parsed.data.from ? parsed.data.to : article.primaryCategory || article.category,
                secondaryCategories,
                categories,
                updatedAt: new Date(),
              },
            },
          },
        };
      });
      const result = await collection.bulkWrite(operations);
      updated = result.modifiedCount;
    } else {
      const result = await collection.updateMany(
        { [field]: parsed.data.from },
        { $set: { [field]: parsed.data.to, updatedAt: new Date() } },
      );
      updated = result.modifiedCount;
    }

    if (!updated) return NextResponse.json({ error: "No matching articles were updated." }, { status: 404 });
    await invalidateNewsroomCache();
    await recordAdminActivity(
      db,
      `taxonomy.${parsed.data.type}.renamed`,
      parsed.data.type,
      parsed.data.from,
      `Renamed ${parsed.data.type} “${parsed.data.from}” to “${parsed.data.to}” across ${updated} articles.`,
    );
    return NextResponse.json({ success: true, updated });
  } catch (error) {
    console.error("Article taxonomy update failed:", error);
    return NextResponse.json({ error: "Taxonomy could not be updated." }, { status: 503 });
  }
}
