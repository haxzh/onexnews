import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { recordAdminActivity } from "@/lib/admin-activity";
import { isSameOrigin } from "@/lib/request-origin";

type Subscriber = {
  _id: ObjectId;
  email: string;
  status: "active" | "unsubscribed";
  source?: string;
  createdAt: Date;
  updatedAt?: Date;
};

const updateSchema = z.object({
  id: z.string().refine(ObjectId.isValid, "Invalid subscriber id."),
  status: z.enum(["active", "unsubscribed"]),
}).strict();

export async function GET(request: NextRequest) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const requestedPage = Number(request.nextUrl.searchParams.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const requestedStatus = request.nextUrl.searchParams.get("status");
  const status: Subscriber["status"] | undefined =
    requestedStatus === "active" || requestedStatus === "unsubscribed" ? requestedStatus : undefined;
  if (requestedStatus && !status) return NextResponse.json({ error: "Invalid subscriber status." }, { status: 400 });
  const filter = status ? { status } : {};
  const limit = 50;

  try {
    const db = await getDb();
    const [subscribers, total] = await Promise.all([
      db.collection<Subscriber>("subscribers").find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      db.collection("subscribers").countDocuments(filter),
    ]);
    return NextResponse.json({
      subscribers: subscribers.map(({ _id, email, status: subscriberStatus, source, createdAt }) => ({
        id: _id.toString(), email, status: subscriberStatus, source, createdAt,
      })),
      total,
      page,
      pages: Math.ceil(total / limit),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Subscriber list failed:", error);
    return NextResponse.json({ error: "Unable to load newsletter subscribers." }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Subscriber requests must come from this site." }, { status: 403 });
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid subscriber update." }, { status: 400 });

  try {
    const db = await getDb();
    const subscriberId = new ObjectId(parsed.data.id);
    const subscriber = await db.collection<Subscriber>("subscribers").findOne({ _id: subscriberId }, { projection: { email: 1 } });
    if (!subscriber) return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
    const result = await db.collection("subscribers").updateOne(
      { _id: subscriberId },
      { $set: { status: parsed.data.status, updatedAt: new Date() } },
    );
    if (!result.matchedCount) return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
    await recordAdminActivity(db, "subscriber.updated", "subscriber", parsed.data.id, `Set ${subscriber.email} to ${parsed.data.status}.`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Subscriber update failed:", error);
    return NextResponse.json({ error: "Subscriber could not be updated." }, { status: 503 });
  }
}
