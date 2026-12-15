import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getAdminSession, isAdminRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { recordAdminActivity } from "@/lib/admin-activity";
export async function POST(request: NextRequest) {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return NextResponse.json({ error: "Image storage is not configured. Add Cloudinary credentials." }, { status: 503 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file." }, { status: 400 });
  if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Upload an image smaller than 8 MB." }, { status: 400 });
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = "onexnews/articles";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  const upload = new FormData();
  upload.append("file", file);
  upload.append("api_key", key);
  upload.append("timestamp", timestamp);
  upload.append("folder", folder);
  upload.append("signature", signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: upload });
  const result = await response.json();
  if (!response.ok || !result.secure_url) return NextResponse.json({ error: result.error?.message || "Image upload failed." }, { status: 502 });

  try {
    const db = await getDb();
    const session = await getAdminSession();
    await db.collection("assets").insertOne({
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      originalName: file.name,
      uploadedBy: session?.email || "unknown",
      createdAt: new Date(),
    });
    await recordAdminActivity(db, "asset.uploaded", "asset", result.public_id, `Uploaded ${file.name}.`);
    return NextResponse.json({ url: result.secure_url, publicId: result.public_id });
  } catch (error) {
    console.error("Uploaded image could not be added to the media library:", error);
    return NextResponse.json(
      { error: "The image was uploaded, but could not be added to the media library. Check the database connection before retrying." },
      { status: 503 },
    );
  }
}
