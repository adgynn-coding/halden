# Halden

Halden is an open-source, self-hosted prospecting tracker built as a Progressive Web App (PWA) for phone and desktop. It helps solo freelancers and small operators log field contacts, stay on top of daily WhatsApp follow-ups, and see at which stage prospects drop off in their funnel.

> **Project status:** **V1.1 complete** (deployed on Cloudflare Workers + Neon Postgres).

## What Halden includes

- **Fast prospect entry & editing:** record name, phone number (10-digit Côte d'Ivoire format normalized automatically, with live duplicate warnings online and offline), business type, channel (`Visite`, `Appel`, `WhatsApp`), status, problem noted, and follow-up date.
- **Daily follow-up queue (`Relances`):** surfaces contacts whose follow-up date is today or overdue (`Africa/Abidjan` time zone) with direct WhatsApp click-to-chat links (`https://wa.me/225XXXXXXXXXX`), inline status updates, and one-tap rescheduling (`+1j`, `+3j`, `+7j`). Halden never sends messages automatically.
- **Web Push follow-up reminders (desktop & mobile PWA):** zero-dependency Web Crypto RFC 8291 (`aes128gcm`) + VAPID ES256 notifications triggered automatically by Cloudflare Cron Triggers at 08:00 and 14:00 (`Africa/Abidjan`) when follow-ups are due, plus an instant test button.
- **Cumulative conversion funnel (`Funnel`):** tracks progression across `Contacté`, `A répondu`, `Problème discuté`, `Démo`, and `Vendu` using each prospect's `highest_stage`, so contacts marked `Perdu` remain accurately counted in every stage they reached.
- **CSV import:** parses `,` and `;` CSV files (French or English headers, `YYYY-MM-DD` and `DD/MM/YYYY` dates) with preview, validation, and duplicate detection before saving.
- **Installable PWA & offline mode:** installable on phone and desktop with a native Service Worker, cached read access, and a local IndexedDB write queue (`outbox`) that syncs automatically when connectivity returns (and clears local cache on sign-out).
- **Light & dark themes:** flat `1px`-hairline interface documented in [DESIGN.md](./DESIGN.md).

## Out of scope for V1

Halden intentionally avoids feature bloat in V1: no automated or bulk messaging, no scraping, no AI-generated outreach copy, no multi-tenant accounts, and no billing. Browser-side OCR (V2) and Web Push follow-up reminders are tracked for future versions after real field usage.

## Tech stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Database & ORM:** Neon Postgres (`@neondatabase/serverless`) + Drizzle ORM
- **Authentication:** Better Auth (single-account self-hosted setup, Web Crypto PBKDF2-SHA-256, public sign-up disabled by default)
- **Validation:** Zod
- **Icons & Typography:** Tabler Icons (`@tabler/icons-react`), Cabinet Grotesk & Satoshi (Fontshare, self-hosted)
- **PWA / Offline:** Web App Manifest (`src/app/manifest.ts`), Service Worker (`public/sw.js`), IndexedDB outbox
- **Hosting:** Cloudflare Workers via `@opennextjs/cloudflare`

## Self-hosting setup

### 1. Clone and install

```bash
git clone <your-repo-url>
cd halden
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your Neon Postgres URL and a 32-byte random secret:

```bash
cp .env.example .env.local
```

Push the Drizzle schema to Neon:

```bash
npm run db:push
```

### 3. Create your single owner account

1. Set `ALLOW_SIGNUP="true"` temporarily in `.env.local`.
2. Start local dev (`npm run dev`), open `http://localhost:3000/login`, and create your owner account (10+ character password).
3. Set `ALLOW_SIGNUP="false"` in `.env.local`. Even if left `true`, Better Auth's `databaseHooks` blocks any second user account from being created.

### 4. Deploy to Cloudflare Workers

```bash
npm run cf:build
npm run cf:deploy
```

Then configure your production secrets via Wrangler CLI (never commit secrets into `wrangler.jsonc`):

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put BETTER_AUTH_SECRET
npx wrangler secret put BETTER_AUTH_URL
npx wrangler secret put NEXT_PUBLIC_APP_URL
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY
npx wrangler secret put VAPID_SUBJECT
npx wrangler secret put CRON_SECRET
```

### 5. Run tests and typecheck

```bash
npm run typecheck
npm test
```

## Security & privacy model

- **No secrets in Git:** `.env*`, `.dev.vars*`, and local artifacts are ignored via `.gitignore`.
- **Authenticated data routes:** every page and API route verifies an active session and scopes all queries by `user_id` with server-side Zod validation.
- **Data minimization:** collect only what is needed for prospecting, never log personal contact details, delete any prospect permanently on request, and clear local offline caches on sign-out.

## License

Licensed under the [MIT License](./LICENSE).
