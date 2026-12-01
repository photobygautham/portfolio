# Photography Portfolio

A personal photography portfolio with an admin panel, built on a fully **free-tier** stack that requires **no credit card**.

## Stack

| Layer      | Technology                                                 |
| ---------- | ---------------------------------------------------------- |
| Framework  | Next.js 16 (App Router) + TypeScript                       |
| Styling    | Tailwind CSS v4 + shadcn/ui (base-nova)                    |
| Database   | Neon Postgres + Drizzle ORM                                |
| Auth       | Auth.js v5 (next-auth) with GitHub OAuth                   |
| Images     | Cloudinary free plan (direct browser → Cloudinary uploads) |
| Validation | Zod v4                                                     |
| Deploy     | Vercel Hobby                                               |

---

## Local Setup

### 1. Prerequisites

- **Node.js** ≥ 20 (tested on 26)
- **pnpm** ≥ 9 (`npm i -g pnpm`)
- **Git**

### 2. Clone & Install

```bash
git clone <your-repo-url>
cd portfolio
pnpm install
```

### 3. Environment Variables

```bash
cp .env.example .env
```

Fill in every variable in `.env` (see the table below).

### 4. Configure GitHub OAuth App

1. Go to **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**
2. Set **Homepage URL** to `http://localhost:3000`
3. Set **Authorization callback URL** to `http://localhost:3000/api/auth/callback/github`
4. Copy the **Client ID** → `AUTH_GITHUB_ID`
5. Generate a **Client Secret** → `AUTH_GITHUB_SECRET`

### 5. Set up Neon Postgres

1. Create a free account at [neon.tech](https://neon.tech) (no credit card)
2. Create a project and copy the **connection string** → `DATABASE_URL`

### 6. Set up Cloudinary

1. Create a free account at [cloudinary.com](https://cloudinary.com) (no credit card)
2. From the dashboard copy:
   - **Cloud name** → `CLOUDINARY_CLOUD_NAME` **and** `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
   - **API Key** → `CLOUDINARY_API_KEY`
   - **API Secret** → `CLOUDINARY_API_SECRET`

### 7. Run Migrations

```bash
pnpm db:migrate
```

This applies the Drizzle schema to your Neon database.

### 8. (Optional) Seed Sample Data

```bash
pnpm db:seed
```

Creates sample albums, tags, and photo records with placeholder Cloudinary public_ids.  
The photos will show broken images until you upload real ones via the admin panel.

### 9. Start Dev Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000)  
Admin panel: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## Environment Variables

| Variable                            | Description                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `DATABASE_URL`                      | Neon Postgres connection string                                                            |
| `AUTH_SECRET`                       | Random secret for Auth.js session encryption. Generate with `openssl rand -hex 32`         |
| `AUTH_GITHUB_ID`                    | GitHub OAuth App Client ID                                                                 |
| `AUTH_GITHUB_SECRET`                | GitHub OAuth App Client Secret                                                             |
| `ADMIN_EMAIL`                       | The **only** GitHub account email that may access `/admin`                                 |
| `CLOUDINARY_CLOUD_NAME`             | Cloudinary cloud name (server-side only)                                                   |
| `CLOUDINARY_API_KEY`                | Cloudinary API key (server-side only)                                                      |
| `CLOUDINARY_API_SECRET`             | Cloudinary API secret — **never expose this client-side**                                  |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Same cloud name, exposed to browser for delivery URLs                                      |
| `NEXT_PUBLIC_SITE_URL`              | Your public URL (e.g. `https://yourname.vercel.app`) — used in sitemap                     |
| `GMAIL_APP_PASSWORD`                | Optional Gmail App Password for contact form email delivery (free, no credit card)         |
| `CONTACT_RECIPIENT_EMAIL`           | Optional contact form recipient (defaults to Settings email or `photobygautham@gmail.com`) |
| `GMAIL_APP_PASSWORD`                | Optional Gmail App Password for contact form email delivery (free, no credit card) |
| `CONTACT_RECIPIENT_EMAIL`           | Optional contact form recipient (defaults to Settings email or `photobygautham@gmail.com`) |

---

## Deploying to Vercel

### 1. Push to GitHub

```bash
git remote add origin <your-github-repo-url>
git push -u origin main
```

### 2. Import into Vercel

1. Log into [vercel.com](https://vercel.com)
2. Click **Add New → Project** and import your GitHub repo
3. Leave the framework preset as **Next.js**
4. Click **Deploy**

### 3. Add Environment Variables

In the Vercel project **Settings → Environment Variables**, add every variable from the table above.

Set `NEXT_PUBLIC_SITE_URL` to your Vercel domain (e.g. `https://yourname.vercel.app`).

### 4. Update GitHub OAuth Callback URL

Go back to your GitHub OAuth App settings and add a **second callback URL**:

```
https://yourname.vercel.app/api/auth/callback/github
```

GitHub allows multiple callback URLs — keep the `localhost` one for local dev.

### 5. Redeploy

Trigger a redeploy in Vercel after adding env vars (Settings → Deployments → Redeploy).

---

## Admin Panel

Navigate to `/admin` and sign in with the GitHub account whose email matches `ADMIN_EMAIL`.

| Section          | What you can do                                                                                                                                    |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**    | Photo & album counts, quick links                                                                                                                  |
| **Upload**       | Drag-and-drop multi-file upload; files go directly from browser to Cloudinary (never through Vercel). EXIF is extracted client-side before upload. |
| **Photos**       | Edit title, alt text, caption, tags, albums, featured flag, visibility. Drag-to-reorder. Bulk delete (removes from Cloudinary too).                |
| **Albums**       | Create / edit / delete albums. Set cover photo. Drag-to-reorder.                                                                                   |
| **Album detail** | Add/remove photos, reorder within album.                                                                                                           |
| **Settings**     | Site title, tagline, about text, contact email, social links, hero photo.                                                                          |

---

## Image Pipeline

- **No files pass through Vercel functions** — the browser uploads directly to Cloudinary using a server-generated signed URL.
- Images are **downscaled client-side** to max 3000px on the long edge before upload.
- **EXIF is extracted client-side** (via `exifr`). GPS coordinates are explicitly excluded and never stored.
- Delivery URLs always use Cloudinary transformations (`f_auto,q_auto,c_limit`) at a fixed set of widths (`400, 800, 1200, 2000`) — no unbounded derived variants.
- Raw originals are never linked publicly.

---

## Development Commands

| Command            | Description                                |
| ------------------ | ------------------------------------------ |
| `pnpm dev`         | Start development server                   |
| `pnpm build`       | Production build                           |
| `pnpm typecheck`   | TypeScript type check                      |
| `pnpm lint`        | ESLint                                     |
| `pnpm format`      | Prettier format                            |
| `pnpm db:migrate`  | Apply Drizzle migrations to Neon           |
| `pnpm db:generate` | Generate new migration from schema changes |
| `pnpm db:studio`   | Open Drizzle Studio (DB browser)           |
| `pnpm db:seed`     | Insert sample data                         |

---

## Manual Configuration Checklist

Things you must set up yourself (cannot be automated):

- [ ] Create GitHub OAuth App and copy Client ID + Secret
- [ ] Create Neon project and copy connection string
- [ ] Create Cloudinary account and copy cloud name / API key / secret
- [ ] Run `pnpm db:migrate` after cloning
- [ ] Set `AUTH_SECRET` to a fresh random value (`openssl rand -hex 32`)
- [ ] Set `ADMIN_EMAIL` to your GitHub account email (the one that shows in GitHub Settings → Emails)
- [ ] After deploying to Vercel: add the production callback URL to your GitHub OAuth App
- [ ] In Admin → Settings: fill in your site title, tagline, about text, contact email, and social links
- [ ] In Admin → Upload: upload your photos; until then the seed data shows broken images
