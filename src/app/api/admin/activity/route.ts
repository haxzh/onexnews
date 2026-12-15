import { NextRequest, NextResponse } from "next/server";
import type { ObjectId } from "mongodb";
import { isAdminRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

type Activity = {
  _id: ObjectId;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  actor: string;
  createdAt: Date;
};

export async function GET(request: NextRequest) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const requestedPage = Number(request.nextUrl.searchParams.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = 50;

  try {
    const db = await getDb();
    const [entries, total] = await Promise.all([
      db.collection<Activity>("activityLogs").find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      db.collection("activityLogs").countDocuments({}),
    ]);
    return NextResponse.json({
      activity: entries.map(({ _id, ...entry }) => ({ id: _id.toString(), ...entry })),
      total,
      page,
      pages: Math.ceil(total / limit),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Admin activity history lookup failed:", error);
    return NextResponse.json({ error: "Unable to load editorial activity." }, { status: 503 });
  }
}
