import { connectToDatabase, isApplyRequested } from "./lib/migration-db.mjs";

const identifiers = ["54gu75i", "iugjkhv", "ehr6tj", "jilmktmu77ijt"];
const rollback = process.argv.includes("--rollback");

async function main() {
  const apply = isApplyRequested();
  if (rollback && !apply) throw new Error("Use --apply together with --rollback to restore archived article statuses.");
  const { client, db } = await connectToDatabase();
  try {
    const collection = db.collection("articles");
    const filter = rollback
      ? { migrationPlaceholderPreviousStatus: { $exists: true }, status: "draft" }
      : {
          $or: identifiers.flatMap((identifier) => [
            { slug: identifier },
            { title: identifier },
            { _id: identifier },
          ]),
          status: { $in: ["published", "scheduled"] },
          migrationPlaceholderPreviousStatus: { $exists: false },
        };
    const matches = await collection.find(filter, {
      projection: { _id: 1, title: 1, status: 1, migrationPlaceholderPreviousStatus: 1 },
    }).toArray();

    if (apply && rollback) {
      for (const article of matches) {
        await collection.updateOne(
          { _id: article._id, status: "draft", migrationPlaceholderPreviousStatus: { $exists: true } },
          {
            $set: { status: article.migrationPlaceholderPreviousStatus },
            $unset: { migrationPlaceholderPreviousStatus: "", migrationPlaceholderArchivedAt: "" },
          },
        );
      }
    } else if (apply) {
      const archivedAt = new Date();
      for (const article of matches) {
        await collection.updateOne(
          { _id: article._id, status: article.status, migrationPlaceholderPreviousStatus: { $exists: false } },
          {
            $set: {
              status: "draft",
              migrationPlaceholderPreviousStatus: article.status,
              migrationPlaceholderArchivedAt: archivedAt,
            },
          },
        );
      }
    }

    console.log(`${apply ? "Applied" : "Dry run"}: ${matches.length} placeholder article(s) ${rollback ? "ready to restore" : "matched for unpublishing"}.`);
    if (!apply) console.log("No data was changed. Run with --apply after reviewing a database backup.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Placeholder article migration failed:", error);
  process.exitCode = 1;
});
