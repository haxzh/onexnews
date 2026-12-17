import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminRequest } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { recordAdminActivity } from "@/lib/admin-activity";
import { invalidateNewsroomCache } from "@/lib/redis-cache";
import { isSameOrigin } from "@/lib/request-origin";

const settingsSchema = z.object({
  defaultAuthor: z.string().trim().min(2).max(80),
  newsletterEnabled: z.boolean(),
  newsletterIntro: z.string().trim().max(240),
  publicTheme: z.enum(["light", "dark", "system"]).default("light"),
}).strict();

const defaults = {
  defaultAuthor: "ONEXNEWS Desk",
  newsletterEnabled: true,
  newsletterIntro: "A concise selection of newsroom stories, delivered to your inbox.",
  publicTheme: "light",
};
type SettingsRecord = { _id: string; defaultAuthor?: string; newsletterEnabled?: boolean; newsletterIntro?: string; publicTheme?: "light" | "dark" | "system" };

export async function GET() {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const settings = await (await getDb()).collection<SettingsRecord>("siteSettings").findOne({ _id: "newsroom" });
    return NextResponse.json({
      settings: {
        defaultAuthor: settings?.defaultAuthor || defaults.defaultAuthor,
        newsletterEnabled: settings?.newsletterEnabled ?? defaults.newsletterEnabled,
        newsletterIntro: settings?.newsletterIntro || defaults.newsletterIntro,
        publicTheme: settings?.publicTheme || defaults.publicTheme,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Newsroom settings lookup failed:", error);
    return NextResponse.json({ error: "Unable to load newsroom settings." }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Settings requests must come from this site." }, { status: 403 });
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid newsroom settings." }, { status: 400 });

  try {
    const db = await getDb();
    await db.collection<SettingsRecord>("siteSettings").updateOne(
      { _id: "newsroom" },
      { $set: { ...parsed.data, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true },
    );
    await invalidateNewsroomCache();
    await recordAdminActivity(db, "settings.updated", "settings", "newsroom", "Updated newsroom and newsletter settings.");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Newsroom settings update failed:", error);
    return NextResponse.json({ error: "Newsroom settings could not be saved." }, { status: 503 });
  }
}
