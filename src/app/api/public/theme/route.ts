import { NextResponse, connection } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    await connection();
    const settings = await (await getDb())
      .collection<{ _id: string; publicTheme?: "light" | "dark" | "system" }>("siteSettings")
      .findOne({ _id: "newsroom" }, { projection: { publicTheme: 1 } });
    const publicTheme = settings?.publicTheme === "dark" || settings?.publicTheme === "system"
      ? settings.publicTheme
      : "light";
    return NextResponse.json(
      { publicTheme },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Public theme lookup failed:", error);
    return NextResponse.json({ publicTheme: "light" }, { status: 200 });
  }
}
