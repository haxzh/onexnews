# ONEXNEWS

ONEXNEWS is a responsive digital newsroom and news-publishing website. Readers browse published stories, news categories, images, and editorial coverage; editors manage articles through a protected dashboard.

> This is a news and editorial platform, not an e-commerce storefront.

## Project brief for Claude and other coding assistants

- Build for an online news publication: prioritize readable stories, clear categories, editorial imagery, search, and mobile-friendly navigation.
- The visual direction is a clean, premium newsroom: white surfaces, dark navy accents, large editorial headlines, and image-led story cards.
- The homepage hero automatically slides through recent stories. The “Latest coverage” section below it is a separate, static card grid.
- Public pages show published articles. Drafts are for editors and must not appear in public listings.
- Reuse the existing App Router pages, shared components, article schema, and database helpers instead of creating parallel systems.
- The active shared site header is `src/components/Navbar/page.tsx`.
- Read `AGENTS.md` before making code changes. This project pins Next.js 16.5.1; consult the installed Next.js documentation in `node_modules/next/dist/docs/` for the relevant API before changing Next.js code.

## What the website does

### Public newsroom

- Homepage with a rotating, image-led featured-news hero and a latest-coverage grid.
- Searchable news archives with category, author, tag, date-range, and popularity filters; individual article pages.
- Author and topic archives, plus generated `sitemap.xml`, `robots.txt`, and `rss.xml`.
- Article reading progress, related topic links, view/like/bookmark actions, sharing, and moderated comments.
- Category pages for Education, Business, Real State, Events, Assets, Photo & Gallery, Corporate News, and CSR Activity.
- Trending, about, contact, editorial-policy, privacy-policy, and terms pages.
- Responsive navigation and newsroom links for readers.

The current top navigation is defined in `src/components/Navbar/page.tsx`. Keep route spelling and capitalization consistent with the folders in `src/app` (some existing routes contain spaces or uppercase letters).

### Editorial dashboard

- Admin login: `/admin/login`
- Dashboard: `/admin`
- Article list: `/admin/articles`
- Create article: `/admin/articles/new`
- Edit article: `/admin/articles/[id]`

The dashboard supports scheduled publishing, article revision history, media management, subscriber management, analytics, homepage story ordering, newsroom settings, comment moderation, and editorial activity history. The first admin account is configured using environment variables; an optional editor account can be configured separately. There is no public admin registration flow. Admin sessions use a signed, HTTP-only cookie and server-side authorization.

Scheduled publishing can be triggered by a deployment scheduler using the protected publishing endpoint. Set `CRON_SECRET` and send it as a bearer token; keep the value private.

## Technology and data flow

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS 4 and Lucide icons
- MongoDB Atlas stores article records in the `articles` collection.
- `src/lib/article-schema.ts` validates article input. Keep it aligned with the article editor and API handlers.
- `src/lib/db.ts` provides the MongoDB connection; `src/types/article.ts` defines the article types.
- Cloudinary stores article images and videos under `onexnews/articles`. Public Cloudinary images request display-sized `f_auto`/`q_auto` renditions, with responsive widths for the hero; original uploads remain unchanged. Images are limited to 8 MB; MP4, WebM, and MOV videos are limited to 50 MB. YouTube and Vimeo videos can also be embedded by URL.
- Upstash Redis is optional. When configured, `src/lib/redis-cache.ts` caches public news data; MongoDB remains the source of truth.
- Article metadata and organization structured data are generated for search and sharing.

Typical publishing flow: an editor creates an article, fills in its title, content, primary category and up to two secondary categories, and adds a cover image with meaningful alt text. Drafts may be saved before meeting the publication checks; published and scheduled stories require a headline of at least 12 characters, at least 200 characters of body text, a 40–200 character summary, and an accessible cover image. Empty summaries are generated from complete sentence boundaries when possible. The article editor supports text formatting, links, inline images, uploaded videos, and YouTube/Vimeo embeds. Rich content is validated and stored as a versioned document; existing plain-text articles continue to display normally. Public listings and `/article/[slug]` display published articles.

## Useful project map

| Path | Purpose |
| --- | --- |
| `src/app/` | Public pages, admin pages, and API route handlers |
| `src/app/api/` | Public article endpoints and protected admin endpoints |
| `src/components/Navbar/page.tsx` | Shared responsive site header and main navigation |
| `src/components/blog/` | Article cards and shared category-page UI |
| `src/components/admin/` | Admin dashboard and article editor |
| `src/components/screens/home/` | Homepage hero and other homepage sections |
| `src/lib/db.ts` | MongoDB connection |
| `src/lib/article-schema.ts` | Zod validation for article input |
| `src/lib/admin-auth.ts` | Admin credential checks and session helpers |
| `src/lib/redis-cache.ts` | Optional Redis caching |
| `src/types/article.ts` | Shared article types |
| `src/assets/` | Local brand assets |

## Local setup

Use pnpm (the repository includes `pnpm-lock.yaml`):

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy `.env.example` to `.env` and replace the example values with your own credentials.
3. Start the development server:

   ```bash
   pnpm dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

Useful commands:

```bash
pnpm lint
pnpm build
pnpm start
```

### Database migrations

The migration scripts are dry-run by default and do not delete records. Back up the database before applying changes:

```bash
pnpm run db:migrate:articles
pnpm run db:migrate:articles -- --apply
pnpm run db:migrate:placeholders
pnpm run db:migrate:placeholders -- --apply
pnpm run db:migrate:placeholders -- --rollback --apply
pnpm run db:setup-indexes
pnpm run db:setup-indexes -- --apply
```

The article migration backfills primary/secondary categories, converts legacy cover-image URLs to metadata objects, and fills missing excerpts/read times where it can do so without cutting a sentence. The placeholder migration marks the four identified placeholder stories as drafts and records their prior statuses for rollback. Index setup reports conflicts such as duplicate slugs instead of hiding them. Review dry-run output and verify the target database before using `--apply`.

## Environment variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `MONGODB_DB` | No | Database name; defaults to `onexnews` |
| `ADMIN_EMAIL` | Yes for admin login | Admin login email |
| `ADMIN_PASSWORD` | Yes for admin login | Strong admin password |
| `ADMIN_JWT_SECRET` | Yes for admin login | Random signing secret of at least 32 characters |
| `EDITOR_EMAIL` | No | Optional editor login email |
| `EDITOR_PASSWORD` | No | Optional editor login password |
| `CRON_SECRET` | For scheduled publishing | Secret bearer token required by the scheduled-publishing endpoint |
| `CLOUDINARY_CLOUD_NAME` | For media uploads | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | For media uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For media uploads | Cloudinary API secret |
| `UPSTASH_REDIS_REST_URL` | No | Enables the optional Redis cache when used with its token |
| `UPSTASH_REDIS_REST_TOKEN` | No | Upstash Redis REST token |
| `NEXT_PUBLIC_SITE_URL` | No | Production site URL used for metadata and structured data |

Never commit `.env` or real credentials. Configure production values in the deployment provider’s environment settings.

## Deployment checklist

- Set the production environment variables.
- Use a MongoDB database user with only the permissions the app needs, and allow the deployment to connect to MongoDB Atlas.
- Configure Cloudinary credentials if editors need image or video uploads.
- Set `NEXT_PUBLIC_SITE_URL` to the production domain.
- Run `pnpm lint` and `pnpm build`, then deploy the production build.
