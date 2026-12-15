import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
import { ensureScheduledArticleIndex } from "@/lib/scheduled-articles";

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization") || "";
  const expected = secret ? `Bearer ${secret}` : "";
  const valid = Boolean(expected) &&
    Buffer.byteLength(authorization) === Buffer.byteLength(expected) &&
    timingSafeEqual(Buffer.from(authorization), Buffer.from(expected));
  if (!valid) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  try {
    const now = new Date();
    const db = await getDb();
    await ensureScheduledArticleIndex(db);
    const result = await db.collection("articles").updateMany(
      { status: "scheduled", scheduledAt: { $lte: now } },
      [
        {
          $set: {
            status: "published",
            publishedAt: "$scheduledAt",
            scheduledAt: null,
            updatedAt: now,
          },
        },
      ],
    );
    if (result.modifiedCount) await invalidateNewsroomCache();
    return NextResponse.json({ published: result.modifiedCount });
  } catch (error) {
    console.error("Scheduled article publishing failed:", error);
    return NextResponse.json({ error: "Scheduled articles could not be published." }, { status: 503 });
  }
}
