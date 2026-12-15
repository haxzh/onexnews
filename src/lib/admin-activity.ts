import type { Db } from "mongodb";
import { getAdminSession } from "@/lib/admin-auth";

type ActivityGlobal = typeof globalThis & {
  onexActivityIndexes?: Promise<void>;
};

const globalForIndex = globalThis as ActivityGlobal;

export async function recordAdminActivity(
  db: Db,
  action: string,
  targetType: string,
  targetId: string,
  summary: string,
) {
  try {
    let indexPromise = globalForIndex.onexActivityIndexes;
    if (!indexPromise) {
      indexPromise = db.collection("activityLogs").createIndex(
        { createdAt: -1 },
        { name: "activity_created_at" },
      ).then(() => undefined);
      globalForIndex.onexActivityIndexes = indexPromise;
    }
    await indexPromise;
    const session = await getAdminSession();
    await db.collection("activityLogs").insertOne({
      action,
      targetType,
      targetId,
      summary,
      actor: session?.email || "system",
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("Unable to record editorial activity:", error);
    globalForIndex.onexActivityIndexes = undefined;
  }
}
