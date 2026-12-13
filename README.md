# Halden

Halden is an open-source, self-hosted prospecting tracker built as a Progressive Web App (PWA) for phone and desktop. It helps solo freelancers and small operators log field contacts, stay on top of daily follow-ups, and measure where prospects drop off in their funnel.

> **Project status:** Early active development (Phase 1 — architecture and design specification complete; application implementation starts in Phase 2).

## What Halden does (V1 scope)

- **Fast prospect entry & editing:** record name, phone number (10-digit Côte d'Ivoire format normalized on input, with duplicate warning), business type, acquisition channel (visit, call, WhatsApp), status, problem noted, and follow-up date.
- **Follow-up today queue:** surfaces contacts whose follow-up date is today or overdue (using the `Africa/Abidjan` time zone) with direct WhatsApp links (`https://wa.me/225XXXXXXXXXX`). Halden never sends messages automatically.
- **Conversion funnel:** tracks progression across `Contacted`, `Replied`, `Problem discussed`, `Demo`, and `Sold` using each prospect's `highest_stage` so contacts marked `Lost` remain accurately counted in the stages they reached.
- **CSV import:** import existing contacts into your database.
- **Offline-capable PWA (Phase 4):** installable on mobile and desktop with offline read access and a local write queue synced automatically when connectivity returns.
- **Light & dark themes:** warm flat interface documented in [DESIGN.md](./DESIGN.md).

## Out of scope for V1

Halden intentionally avoids feature bloat in V1: no automated or bulk messaging, no scraping, no AI-generated outreach copy, no multi-tenant accounts, and no payment billing. Browser-side OCR for reading numbers from photos/screenshots is planned for V2 after V1 field usage.

## Tech stack

- **Framework:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Database & ORM:** Neon Postgres (`@neondatabase/serverless`) + Drizzle ORM
- **Authentication:** Better Auth (single-account self-hosted setup, public sign-up disabled by default)
- **Validation:** Zod
- **Icons & Typography:** Tabler Icons (`@tabler/icons-react`), Cabinet Grotesk & Satoshi (Fontshare, self-hosted)
- **PWA / Offline:** Serwist + IndexedDB write outbox
- **Hosting:** Cloudflare Workers via `@opennextjs/cloudflare`

## Self-hosting & security model

Halden is designed to be self-hosted as a private personal workspace:

- **No secrets in version control:** database URLs, auth secrets, and credentials live exclusively in `.env.local` (development) or Cloudflare Workers Secrets (production).
- **Closed registration by default:** public sign-up stays disabled (`ALLOW_SIGNUP=false`) once the owner account is created.
- **Authenticated data routes:** every read and write endpoint requires an active session and server-side Zod validation.
- **Data minimization:** store only what is needed for prospecting, never log personal contact details, and delete prospects permanently on request.

Setup instructions and `.env.example` will be added as the Next.js project is scaffolded in Phase 2.

## Roadmap

1. **Phase 1 — Specification & Design System:** V1 scope, tech stack, [DESIGN.md](./DESIGN.md), open-source repo setup. *(Current)*
2. **Phase 2 — Core App & Auth:** Next.js scaffold, Neon/Drizzle schema, Better Auth, early Cloudflare Workers deployment, prospect CRUD with phone normalization and duplicate detection.
3. **Phase 3 — Follow-ups & Funnel:** daily follow-up queue (`Africa/Abidjan`), WhatsApp links, funnel stage calculations, CSV import, unit tests.
4. **Phase 4 — Offline PWA & QA:** Serwist service worker, offline read cache, IndexedDB write queue synchronization, mobile/tablet/desktop visual and accessibility QA.
5. **Phase 5 (V2) — Optional Browser OCR:** client-side contact extraction from photos/screenshots with manual review before saving.

## Contributing & License

Halden is open source so anyone can inspect, self-host, or adapt the codebase to their own workflow. Please avoid submitting pull requests containing real contact data or credentials.

Licensed under the [MIT License](./LICENSE).
