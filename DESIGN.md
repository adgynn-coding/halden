# Halden — Design System & Frontend Specification

> Mode: **Operate** (task-oriented prospecting workspace). Scanability, field usability on a phone, and predictable hierarchy outrank visual ornament.

## 1. Visual Identity & Principles

Halden uses a warm, flat, editorial-utility aesthetic built around earth tones, thin `1px` hairlines, and high-legibility typography.

**Non-negotiable visual rules:**
- **No pure white (`#FFFFFF`) or pure black (`#000000`)** anywhere — including CSS, SVGs, favicons, and the PWA manifest.
- **Flat UI only:** separate regions with spacing, alignment, and `1px` dividers. No floating card containers, no drop shadows, no glassmorphism, no bento grids, no gradients.
- **Restrained components:** `rounded-md` (6px) maximum on controls and inputs; no pill buttons; no pills or badges at the top of pages; no arrows (`→` or arrow icons) inside buttons; no blinking/pulsing dots.
- **Clean typography:** no eyebrow headings above titles, no single italic word inside a title, no middot separators (`A · B · C`), never Inter, Geist, or Open Sans.
- **Icon restraint:** Tabler Icons (`@tabler/icons-react`) exclusively, single stroke width (`1.5`), never 3 or more icon-headed blocks side by side, no emojis as icons, no sparkle/magic icons.
- **Honest UI copy (in French):** concrete sentences describing what the user can do; no filler marketing adjectives, no invented numbers, demo data clearly labeled if ever used.

---

## 2. Color Tokens & Verified WCAG AA Contrast

Theme switching (`light` / `dark`) is controlled via a class/attribute toggle (`data-theme="light" | "dark"`), persisted in `localStorage`, defaulting to system preference without flash on load.

### Light Theme (`Linen`)

| Token | Hex | Role | Verified Contrast |
|---|---|---|---|
| `--bg-canvas` | `#F5F1EA` | Primary page background (`Linen`) | — |
| `--bg-subtle` | `#F8F4EE` | Sidebar & subtle secondary band (`Vanilla`) | — |
| `--bg-hover` | `#E4DDCC` | Row/item hover & active nav surface (`Soft Dune`) | — |
| `--border-hairline` | `#D7C9B8` | `1px` structural dividers & input borders (`Khaki`) | — |
| `--text-primary` | `#252525` | Headings, table values, primary labels | `13.62:1` on Linen (AAA) |
| `--text-secondary` | `#443A35` | Body copy, metadata, secondary labels (`Umber`) | `9.80:1` on Linen (AAA) |
| `--text-muted` | `#65584E` | Placeholders, timestamps, captions | `6.10:1` on Linen (AA) |
| `--accent` | `#7D5A44` | Primary action fill & interactive accent (`Cocoa`) | `5.46:1` on Linen (AA) |
| `--accent-hover` | `#4A342A` | Primary button hover (`Espresso`) | `10.27:1` on Linen (AAA) |
| `--accent-ink` | `#F5F1EA` | Text on `--accent` / `--accent-hover` buttons | `5.46:1` / `10.27:1` (AA/AAA) |
| `--status-danger` | `#9E3B2B` | Overdue follow-ups, destructive actions, errors | `5.99:1` on Linen (AA) |
| `--status-success` | `#3D6647` | Sold status, save confirmation, synced state | `5.85:1` on Linen (AA) |
| `--status-warning` | `#8A5A1A` | Duplicate phone warning, offline/pending sync | `5.24:1` on Linen (AA) |

### Dark Theme (`Charcoal Earth`)

| Token | Hex | Role | Verified Contrast |
|---|---|---|---|
| `--bg-canvas` | `#252525` | Primary page background | — |
| `--bg-subtle` | `#1D1B1A` | Sidebar & recessed input/header band | — |
| `--bg-hover` | `#332E2B` | Row/item hover & active nav surface | — |
| `--border-hairline` | `#443A35` | `1px` structural dividers & input borders (`Umber`) | — |
| `--text-primary` | `#F5F1EA` | Headings, table values, primary labels (`Linen`) | `13.62:1` on `#252525` (AAA) |
| `--text-secondary` | `#E4DDCC` | Body copy, metadata (`Soft Dune`) | `11.32:1` on `#252525` (AAA) |
| `--text-muted` | `#C5B49D` | Placeholders, captions (`Classic Taupe`) | `7.58:1` on `#252525` (AAA) |
| `--accent` | `#C5B49D` | Primary action fill (`Classic Taupe`) | `7.58:1` on `#252525` (AAA) |
| `--accent-hover` | `#B2967D` | Primary button hover (`Camel`) | `5.51:1` on `#252525` (AA) |
| `--accent-ink` | `#252525` | Text on `--accent` / `--accent-hover` buttons | `7.58:1` / `5.51:1` (AAA/AA) |
| `--status-danger` | `#E07A68` | Overdue follow-ups, destructive actions, errors | `5.22:1` on `#252525` (AA) |
| `--status-success` | `#7BB588` | Sold status, save confirmation, synced state | `6.43:1` on `#252525` (AA) |
| `--status-warning` | `#D9A45B` | Duplicate phone warning, offline/pending sync | `6.87:1` on `#252525` (AA) |

---

## 3. Typography

Fonts are self-hosted from **Fontshare** (`.woff2`) via `next/font/local` for consistent rendering, zero external font requests, and reliable offline support.

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display / Headings | `Cabinet Grotesk` | `500`, `700` | Page titles (`24px–28px`), section titles (`18px`), key funnel figures (`28px–32px`) |
| Body / UI | `Satoshi` | `400`, `500`, `700` | Navigation, form labels, inputs, table rows, helper copy (`14px–16px`) |

**Typography rules:**
- Minimum input font size on mobile: `16px` (prevents iOS Safari auto-zoom on focus).
- Apply `font-variant-numeric: tabular-nums` to all phone numbers (`07 XX XX XX XX`), dates, counts, and conversion percentages so columns align vertically.
- Line height: `1.2` for headings, `1.5` for prose/notes, `1.35` for compact table rows.

---

## 4. Iconography

- Library: `@tabler/icons-react` (tree-shaken named imports only).
- Single stroke weight across the entire app: `stroke={1.5}`.
- Sizes: `18px` inside buttons/nav items, `20px` in mobile bottom navigation, `16px` inline metadata.
- Every icon-only control (e.g. theme toggle) must include a French `aria-label`.

---

## 5. Layout Architecture & Responsive Breakpoints

The workspace adapts the navigation clarity of modern operational dashboards to a strict flat `1px`-hairline layout:

### Desktop (`1440px`, and `>= 1024px`)
- **Fixed Left Sidebar (`220px` wide, `border-right: 1px solid var(--border-hairline)`):**
  - Top: `Halden` wordmark.
  - Primary navigation (3 items): `Relances du jour`, `Prospects`, `Funnel`.
  - Bottom utility area separated by `1px` rule: Light/Dark theme toggle, sync status indicator (Phase 4), `Déconnexion`.
- **Top Bar (`60px` tall, `border-bottom: 1px solid var(--border-hairline)`):**
  - Left: current screen title (`Cabinet Grotesk`).
  - Right: quick search input (on `Prospects`), single primary CTA (`Ajouter un prospect`, `rounded-md`).
- **Main Content Canvas (`max-width: 1120px`, generous padding `24px–32px`):**
  - KPI / summary strip structured as a flat horizontal grid separated by vertical `1px` hairlines — no cards, no shadows, no icons on every metric cell.
  - Operational lists/tables with clean horizontal `1px` row dividers, sticky table header, and comfortable vertical row rhythm (`48px–56px` min row height).

### Tablet (`768px`)
- Collapsible compact sidebar or top navigation rail with full labels, single-column stacked forms, horizontal scroll guard (zero page-level horizontal overflow).

### Mobile (`390px`, mobile-first)
- **Top Bar (`56px`, sticky, `border-bottom: 1px solid var(--border-hairline)`):** screen title + theme toggle + primary action (`Ajouter`).
- **Main Content:** full-width stacked rows separated by `1px` hairlines. No crowded multi-column tables on small screens — each prospect renders as a structured list row showing Name, Business type, Status text label, Follow-up date, and direct action (`WhatsApp` / `Modifier`).
- **Fixed Bottom Navigation (`64px` + `env(safe-area-inset-bottom)`, `border-top: 1px solid var(--border-hairline)`):** 3 primary tabs (`Relances`, `Prospects`, `Funnel`) with `44px × 44px` minimum touch targets.

---

## 6. Screen Specifications (V1 — UI Copy in French)

| Screen | Route | Primary Action | Core Content |
|---|---|---|---|
| **Relances du jour** (Home) | `/` | `Ajouter un prospect` | Summary strip (à relancer aujourd'hui / en retard), ordered list of prospects with `follow_up_date <= today (Africa/Abidjan)` excluding closed statuses (`Vendu` and `Perdu — …`). Each row shows the current phase, a direct WhatsApp link (`https://wa.me/225XXXXXXXXXX`), grouped quick status `<select>`, and `+1j/+3j/+7j` reschedule controls. |
| **Prospects** | `/prospects` | `Ajouter un prospect` | Top hairline phase tabs with live counts (`Tous`, `Prise de contact`, `Discussion & Démo`, `Offre & Décision`, `Clôture`), contextual status sub-filters inside the active phase (including `Tous les perdus`), search + channel filter, flat divider table (desktop) / stacked list (mobile), CSV import, edit & delete (with confirmation). |
| **Formulaire prospect** | `/prospects/new` & `/prospects/[id]` | `Enregistrer` | Fast mobile-first form: Nom, Téléphone (10 chiffres CI, warning immédiat si doublon), Activité, Canal (`Visite`, `Appel`, `WhatsApp`), two-level `Phase et statut` picker (4 separated phase tabs → concrete status options for that phase), Date de relance, Problème évoqué. Preserves typed values on save error. |
| **Funnel** | `/funnel` | `Voir les prospects` | Top 4-metric strip (`Contactés`, `En cours`, `Vendus`, `Conversion`), cumulative 6-stage narrowing funnel (`Contacté`, `A répondu`, `Problème discuté`, `Démo faite`, `Devis envoyé`, `Vendu`) via `highest_stage` with step-to-step drop-offs, plus a 4-phase breakdown (`Répartition par phase`) with clickable links into `/prospects?group=...&status=...`. |
| **Connexion** | `/login` | `Se connecter` | Centered minimal column (no card shadow, hairline framing only), email + password fields, clear error message on invalid credentials. |

---

## 7. Required UI States

Every data screen must explicitly handle all 6 states:
1. **Empty:** clear French sentence explaining what is empty and one concrete button to act (e.g. *« Aucune relance prévue aujourd'hui. »*).
2. **Loading:** quiet hairline skeleton rows matching real layout dimensions (no spinning overload, no layout shift).
3. **Error:** inline high-contrast `--status-danger` message explaining what failed and offering retry; forms never clear user input on error.
4. **Success:** brief non-blocking status feedback confirming save, update, or deletion.
5. **Offline (Phase 4):** quiet top hairline banner indicating offline mode; cached prospects remain readable and new/edited entries queue locally.
6. **Pending Sync (Phase 4):** discrete text marker (*« En attente de synchronisation »*) on queued records until synced with Neon.

---

## 8. Interaction & Motion Rules

- **Functional motion only:** transitions communicate state change (focus ring, hover fill, drawer/modal entrance, toast appearance). Duration `120ms–180ms`, `ease-out`, animating `opacity` and `transform` only.
- **No decorative or scroll animations.**
- **Reduced motion:** wrap transitions in `@media (prefers-reduced-motion: reduce)` fallback (`transition-duration: 0.01ms`).
- **Mobile-native hygiene:** use `100dvh`, `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`, hover styles scoped to `@media (hover: hover)`, safe-area padding on fixed bottom navigation.
- **Focus visibility:** `2px solid var(--accent)` outline with `2px` offset on `:focus-visible` for every interactive element.

---

## 9. QA & Pre-Review Self-Audit Checklist

Before marking any UI phase complete:
1. Inspect rendered views in a real browser at **`390px` (mobile)**, **`768px` (tablet)**, and **`1440px` (desktop)** in both **Light** and **Dark** themes.
2. Verify zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
3. Verify keyboard navigation, visible focus states, form labels, and `>= 44px` mobile touch targets.
4. Confirm zero occurrences of `#FFFFFF`, `#000000`, card shadows, gradients, pills, button arrows, emojis as icons, or banned marketing copy.
5. Test empty, loading, error, and success states directly — never declare a view done just because it compiles.
