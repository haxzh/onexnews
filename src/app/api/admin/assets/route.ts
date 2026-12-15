import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

type Asset = {
  _id: ObjectId;
  url: string;
  publicId: string;
  resourceType?: "image" | "video";
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
  originalName?: string;
  uploadedBy?: string;
  createdAt: Date;
};

export async function GET(request: NextRequest) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const requestedPage = Number(request.nextUrl.searchParams.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = 40;
  try {
    const db = await getDb();
    const [assets, total] = await Promise.all([
      db.collection<Asset>("assets").find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      db.collection("assets").countDocuments({}),
    ]);
    return NextResponse.json({
      assets: assets.map(({ _id, ...asset }) => ({ id: _id.toString(), ...asset })),
      total,
      page,
      pages: Math.ceil(total / limit),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Media library lookup failed:", error);
    return NextResponse.json({ error: "Unable to load the media library." }, { status: 503 });
  }
}
