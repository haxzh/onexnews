import { ImageResponse } from "next/og";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const alt = "ONEXNEWS article";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ slug: string }> };

export default async function OpenGraphImage({ params }: Props) {
  const { slug } = await params;
  const db = await getDb();
  const article = await db.collection<{ title: string; category: string }>("articles")
    .findOne({ slug, status: "published" }, { projection: { title: 1, category: 1 } });
  const title = article?.title || "Independent perspective. Clear reporting.";
  const category = article?.category || "ONEXNEWS";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b1f3a",
          color: "#ffffff",
          padding: "64px 72px",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 44,
              height: 44,
              border: "2px solid #ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            O
          </div>
          <div style={{ fontSize: 25, fontWeight: 700, letterSpacing: 1 }}>ONEXNEWS</div>
          <div style={{ marginLeft: "auto", color: "#bfdbfe", fontSize: 16, letterSpacing: 3 }}>
            INDEPENDENT NEWSROOM
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              alignSelf: "flex-start",
              border: "1px solid #93c5fd",
              color: "#bfdbfe",
              padding: "9px 14px",
              fontSize: 16,
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            {category}
          </div>
          <div
            style={{
              maxHeight: 270,
              overflow: "hidden",
              fontFamily: "Georgia, serif",
              fontSize: 58,
              fontWeight: 700,
              lineHeight: 1.12,
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ color: "#cbd5e1", fontSize: 18 }}>ONEXNEWS.COM · Clear reporting, thoughtful perspective</div>
      </div>
    ),
    size,
  );
}
