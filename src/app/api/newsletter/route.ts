import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { checkPublicRateLimit } from "@/lib/rate-limit";

const subscriptionInput = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
});

export async function POST(request: Request) {
  const rateLimit = await checkPublicRateLimit(request, "newsletter", 3, 300);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }

  const parsed = subscriptionInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    const now = new Date();
    await (await getDb()).collection("subscribers").updateOne(
      { email: parsed.data.email },
      {
        $set: { status: "active", updatedAt: now },
        $setOnInsert: { email: parsed.data.email, source: "homepage", createdAt: now },
      },
      { upsert: true },
    );
    return NextResponse.json({ message: "You're subscribed to the ONEXNEWS briefing." }, { status: 201 });
  } catch (error) {
    console.error("Newsletter signup failed:", error);
    return NextResponse.json({ error: "Subscription could not be saved right now. Please try again later." }, { status: 503 });
  }
}
