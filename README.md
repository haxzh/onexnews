# ONEXNEWS

A Next.js editorial and news publishing platform with a protected content-management dashboard.

## Stack

- Next.js 16 App Router, React 19 and TypeScript
- Tailwind CSS 4
- MongoDB Atlas for article content
- Cloudinary for hosted cover images
- Signed, HTTP-only admin session cookie

## Local setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy `.env.example` to `.env.local` and fill in every value.

3. Start the development server:

   ```bash
   pnpm dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## Required environment variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `MONGODB_DB` | Database name (default: `onexnews`) |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Strong admin password |
| `ADMIN_JWT_SECRET` | Random secret, at least 32 characters |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

Never commit `.env.local` or real credentials. Set the same variables in your deployment provider's environment settings.

## Admin dashboard

- Login: `/admin/login`
- Overview: `/admin`
- Article manager: `/admin/articles`
- New article: `/admin/articles/new`

The first administrator is configured through environment variables; there is no public admin registration route. The dashboard uses a signed HTTP-only cookie and server-side authorization checks.

## Publishing workflow

Create an article, add a title and content, select a category, upload a cover image, add tags and SEO metadata, then save it as a draft or publish it. Published articles appear on the homepage and category listings and are available at `/article/[slug]`.

## Image storage

Article images are uploaded to Cloudinary under the `onexnews/articles` folder. The application validates image MIME type and enforces an 8 MB upload limit.

## Deployment checklist

- Configure all required environment variables.
- Use a MongoDB Atlas database user with only the permissions needed by this app.
- Allow your deployment's outbound connection to MongoDB Atlas.
- Add the deployment domain to Cloudinary settings if your account requires it.
- Run `pnpm install`, `pnpm build`, and deploy the production build.
