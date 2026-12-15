import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getAdminSession, isAdminRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { recordAdminActivity } from "@/lib/admin-activity";
import { isSameOrigin } from "@/lib/request-origin";

type CloudinaryUploadResult = {
  secure_url?: unknown;
  public_id?: unknown;
  format?: unknown;
  bytes?: unknown;
  width?: unknown;
  height?: unknown;
  error?: { message?: unknown };
};

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Upload requests must come from this site." }, { status: 403 });
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return NextResponse.json({ error: "Media storage is not configured. Add Cloudinary credentials." }, { status: 503 });
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > 51 * 1024 * 1024) {
    return NextResponse.json({ error: "Upload request is larger than 51 MB." }, { status: 413 });
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Upload request must contain valid form data." }, { status: 400 });
  }
  const file = form.get("file");
  const requestedKind = form.get("kind");
  if (requestedKind !== null && requestedKind !== "image" && requestedKind !== "video") {
    return NextResponse.json({ error: "Choose image or video media." }, { status: 400 });
  }
  const kind = requestedKind === "video" ? "video" : "image";
  if (!(file instanceof File)) return NextResponse.json({ error: `Choose a ${kind} file.` }, { status: 400 });
  const maxBytes = kind === "video" ? 50 * 1024 * 1024 : 8 * 1024 * 1024;
  const allowedVideoTypes = ["video/mp4", "video/webm", "video/quicktime"];
  const allowedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
  const isAllowedType = kind === "video" ? allowedVideoTypes.includes(file.type) : allowedImageTypes.includes(file.type);
  if (!isAllowedType || file.size === 0 || file.size > maxBytes) {
    return NextResponse.json({
      error: kind === "video"
        ? "Upload an MP4, WebM, or MOV video smaller than 50 MB."
        : "Upload an image smaller than 8 MB.",
    }, { status: 400 });
  }
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = "onexnews/articles";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  const upload = new FormData();
  upload.append("file", file);
  upload.append("api_key", key);
  upload.append("timestamp", timestamp);
  upload.append("folder", folder);
  upload.append("signature", signature);
  let response: Response;
  let result: CloudinaryUploadResult;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/${kind}/upload`, {
      method: "POST",
      body: upload,
      signal: AbortSignal.timeout(60_000),
    });
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new Error("Cloudinary returned an invalid response.");
    }
    result = payload as CloudinaryUploadResult;
  } catch (error) {
    console.error(`Cloudinary ${kind} upload request failed:`, error);
    return NextResponse.json({ error: `${kind === "image" ? "Image" : "Video"} storage is temporarily unavailable.` }, { status: 502 });
  }
  const secureUrl = typeof result.secure_url === "string" ? result.secure_url : "";
  let validCloudinaryUrl = false;
  try {
    const parsedUrl = new URL(secureUrl);
    validCloudinaryUrl = parsedUrl.protocol === "https:"
      && parsedUrl.hostname === "res.cloudinary.com"
      && parsedUrl.pathname.startsWith(`/${cloud}/`);
  } catch {
    validCloudinaryUrl = false;
  }
  if (!response.ok || !validCloudinaryUrl || typeof result.public_id !== "string") {
    const message = typeof result.error?.message === "string" ? result.error.message : `${kind === "image" ? "Image" : "Video"} upload failed.`;
    return NextResponse.json({ error: message }, { status: 502 });
  }

  try {
    const db = await getDb();
    const session = await getAdminSession();
    await db.collection("assets").insertOne({
      url: secureUrl,
      publicId: result.public_id,
      resourceType: kind,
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
    console.error(`Uploaded ${kind} could not be added to the media library:`, error);
    return NextResponse.json(
      { error: `The ${kind} was uploaded, but could not be added to the media library. Check the database connection before retrying.` },
      { status: 503 },
    );
  }
}
