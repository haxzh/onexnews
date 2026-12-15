import { connectToDatabase, isApplyRequested } from "./lib/migration-db.mjs";

const indexes = {
  articles: [
    [{ slug: 1 }, { name: "articles_slug_unique", unique: true }],
    [{ status: 1, publishedAt: -1 }, { name: "articles_publication_date" }],
    [{ primaryCategory: 1, status: 1, publishedAt: -1 }, { name: "articles_primary_category_publication" }],
    [{ secondaryCategories: 1, status: 1, publishedAt: -1 }, { name: "articles_secondary_category_publication" }],
    [{ tags: 1, status: 1, publishedAt: -1 }, { name: "articles_tag_publication" }],
    [{ author: 1, status: 1, publishedAt: -1 }, { name: "articles_author_publication" }],
    [{ featured: 1, status: 1, publishedAt: -1 }, { name: "articles_featured_publication" }],
    [{ status: 1, scheduledAt: 1 }, { name: "articles_scheduled_publication" }],
  ],
  comments: [
    [{ articleId: 1, status: 1, createdAt: -1 }, { name: "comments_article_moderation_date" }],
    [{ status: 1, createdAt: -1 }, { name: "comments_moderation_date" }],
  ],
  articleRevisions: [
    [{ articleId: 1, createdAt: -1 }, { name: "article_revisions_history" }],
  ],
  dailyStats: [
    [{ articleId: 1, date: 1, visitorHash: 1 }, {
      name: "daily_article_visitor_unique",
      unique: true,
      partialFilterExpression: { visitorHash: { $type: "string" } },
    }],
  ],
  articleEngagements: [
    [{ articleId: 1, visitorHash: 1, action: 1 }, { name: "engagement_article_visitor_action_unique", unique: true }],
    [{ articleId: 1, action: 1 }, { name: "engagement_article_action" }],
  ],
  activityLogs: [
    [{ createdAt: -1 }, { name: "activity_created_at" }],
  ],
};

async function main() {
  const apply = isApplyRequested();
  const { client, db } = await connectToDatabase();
  const failures = [];
  let created = 0;

  try {
    for (const [collectionName, collectionIndexes] of Object.entries(indexes)) {
      for (const [keys, options] of collectionIndexes) {
        if (!apply) {
          console.log(`Would create ${collectionName}.${options.name}`);
          continue;
        }
        try {
          await db.collection(collectionName).createIndex(keys, options);
          created += 1;
          console.log(`Ensured ${collectionName}.${options.name}`);
        } catch (error) {
          failures.push(`${collectionName}.${options.name}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }
  } finally {
    await client.close();
  }

  if (failures.length) {
    console.error("Some indexes could not be created; resolve the listed conflicts and rerun:");
    for (const failure of failures) console.error(`- ${failure}`);
    process.exitCode = 1;
    return;
  }
  console.log(apply ? `Index setup complete: ${created} indexes ensured.` : "Dry run only. Run with --apply to create the listed indexes.");
}

main().catch((error) => {
  console.error("Index setup failed:", error);
  process.exitCode = 1;
});
