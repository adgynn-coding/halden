import { IconBrandWhatsapp } from "@tabler/icons-react";
import Link from "next/link";
import { HaldenLogo } from "./halden-logo";
import { LandingFaq } from "./landing-faq";
import { ThemeToggle } from "./theme-toggle";

const FICTIONAL_PREVIEW_ROWS = [
  {
    name: "Atelier Bamba (fictif)",
    businessType: "Menuiserie",
    phone: "07 01 02 03 04",
    status: "Problème discuté",
    dueLabel: "En retard : 12 déc.",
    overdue: true,
  },
  {
    name: "Salon Cocody (fictif)",
    businessType: "Coiffure",
    phone: "05 12 34 56 78",
    status: "A répondu",
    dueLabel: "Aujourd'hui : 13 déc.",
    overdue: false,
  },
  {
    name: "Optique Plateau (fictif)",
    businessType: "Opticien",
    phone: "01 23 45 67 89",
    status: "Démo",
    dueLabel: "Aujourd'hui : 13 déc.",
    overdue: false,
  },
] as const;

const FICTIONAL_FUNNEL_PREVIEW = [
  { label: "Contacté", count: 12, pct: 100 },
  { label: "A répondu", count: 8, pct: 67 },
  { label: "Démo", count: 4, pct: 33 },
  { label: "Vendu", count: 2, pct: 17 },
] as const;

const FEATURES = [
  {
    title: "Saisie rapide et numéros ivoiriens normalisés",
    description:
      "Enregistrez un prospect sur le terrain depuis votre téléphone. Halden convertit automatiquement les formats locaux et +225 en 10 chiffres et prévient en cas de doublon.",
  },
  {
    title: "Relances du jour et ouverture directe WhatsApp",
    description:
      "Retrouvez chaque matin les contacts à rappeler selon le fuseau Africa/Abidjan, lancez la discussion sur WhatsApp en un geste et décalez la date à +1j, +3j ou +7j.",
  },
  {
    title: "Funnel cumulatif par étape réellement atteinte",
    description:
      "Suivez le passage de Contacté à Vendu. Les prospects marqués Perdu restent comptés dans chaque étape franchie afin de repérer exactement où la conversion chute.",
  },
  {
    title: "Mode hors-ligne PWA et rappels push",
    description:
      "Consultez vos fiches en cache et enregistrez vos modifications sans connexion via une file locale IndexedDB, avec rappels automatiques à 8h et 14h sur PC et mobile.",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    title: "Enregistrer chaque contact dès la sortie d'échange",
    description:
      "Indiquez le nom, le numéro, l'activité, le canal (visite, appel ou WhatsApp), le problème évoqué et la prochaine date de relance.",
  },
  {
    title: "Traiter la liste Relances chaque matin",
    description:
      "Ouvrez Halden sur votre téléphone ou votre ordinateur, contactez les prospects du jour sur WhatsApp puis mettez à jour le statut et la nouvelle échéance en un clic.",
  },
  {
    title: "Lire le Funnel pour ajuster votre approche",
    description:
      "Comparez le nombre de contacts passés d'une étape à la suivante et concentrez vos efforts sur la transition qui perd le plus de prospects.",
  },
] as const;

export function LandingPage({ isSignedIn = false }: { isSignedIn?: boolean }) {
  const primaryHref = isSignedIn ? "/" : "/login";
  const primaryLabel = isSignedIn ? "Ouvrir Halden" : "Se connecter";

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      {/* Top navigation */}
      <header className="sticky top-0 z-20 border-b border-hairline bg-canvas pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-[60px] max-w-[1120px] items-center justify-between gap-4 px-4 lg:px-8">
          <Link
            href={isSignedIn ? "/presentation" : "/"}
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-ink"
          >
            <HaldenLogo size={22} />
            <span>Halden</span>
          </Link>

          <nav
            aria-label="Sections de présentation"
            className="hidden items-center gap-6 text-sm text-ink-secondary md:flex"
          >
            <a
              href="#fonctionnalites"
              className="py-2 transition-colors hover:text-ink"
            >
              Fonctionnalités
            </a>
            <a
              href="#fonctionnement"
              className="py-2 transition-colors hover:text-ink"
            >
              Fonctionnement
            </a>
            <a href="#faq" className="py-2 transition-colors hover:text-ink">
              Questions
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href={primaryHref}
              className="btn-primary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
            >
              {primaryLabel}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-[1120px] px-4 pb-16 pt-12 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="max-w-3xl space-y-5">
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
              Suivez vos prospects sur le terrain et ne ratez plus une relance
              WhatsApp.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              Halden est une application web installable, open source et
              auto-hébergée pour enregistrer vos contacts, organiser vos rappels
              du jour et voir à quelle étape vos prospects décrochent.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={primaryHref}
                className="btn-primary inline-flex min-h-11 items-center rounded-md px-5 text-sm font-medium"
              >
                {primaryLabel}
              </Link>
              <a
                href="#fonctionnalites"
                className="btn-secondary inline-flex min-h-11 items-center rounded-md px-5 text-sm font-medium"
              >
                Découvrir les écrans
              </a>
            </div>
          </div>

          {/* Flat 1px-hairline authentic product preview (labeled fictional) */}
          <div
            aria-label="Aperçu de l'interface Halden avec données fictives"
            className="mt-12 border border-hairline bg-subtle lg:mt-16"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2.5">
                <HaldenLogo size={18} />
                <span className="font-display text-sm font-bold text-ink">
                  Relances
                </span>
              </div>
              <span className="text-xs text-ink-muted">
                Aperçu avec données fictives
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left side: Relances preview */}
              <div className="lg:col-span-8 lg:border-r lg:border-hairline">
                <div className="grid grid-cols-2 border-b border-hairline px-4 sm:px-6">
                  <div className="py-4 pr-4">
                    <p className="text-xs text-ink-muted">Aujourd&apos;hui</p>
                    <p className="tabular-nums mt-0.5 font-display text-2xl font-bold text-ink">
                      2
                    </p>
                  </div>
                  <div className="border-l border-hairline py-4 pl-5">
                    <p className="text-xs text-ink-muted">En retard</p>
                    <p className="tabular-nums mt-0.5 font-display text-2xl font-bold text-danger">
                      1
                    </p>
                  </div>
                </div>

                <ul className="divide-y divide-hairline px-4 sm:px-6">
                  {FICTIONAL_PREVIEW_ROWS.map((row) => (
                    <li
                      key={row.phone}
                      className="flex flex-col gap-2.5 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-baseline gap-x-2.5">
                          <span className="text-sm font-medium text-ink">
                            {row.name}
                          </span>
                          <span className="text-xs text-ink-muted">
                            {row.businessType}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 text-xs text-ink-secondary">
                          <span className="tabular-nums">{row.phone}</span>
                          <span>{row.status}</span>
                          <span
                            className={`tabular-nums ${
                              row.overdue ? "font-medium text-danger" : ""
                            }`}
                          >
                            {row.dueLabel}
                          </span>
                        </div>
                      </div>

                      <div
                        aria-hidden="true"
                        className="flex items-center gap-1.5"
                      >
                        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-ink">
                          <IconBrandWhatsapp size={15} stroke={1.5} />
                          <span>WhatsApp</span>
                        </span>
                        <span className="tabular-nums inline-flex min-h-9 items-center rounded-md border border-hairline px-2.5 text-xs text-ink-secondary">
                          +1j
                        </span>
                        <span className="tabular-nums inline-flex min-h-9 items-center rounded-md border border-hairline px-2.5 text-xs text-ink-secondary">
                          +3j
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right side: Funnel preview */}
              <div className="border-t border-hairline px-4 py-5 sm:px-6 lg:col-span-4 lg:border-t-0">
                <p className="font-display text-sm font-bold text-ink">
                  Funnel (exemple fictif)
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Compteurs cumulés par étape atteinte.
                </p>

                <ul className="mt-5 space-y-4">
                  {FICTIONAL_FUNNEL_PREVIEW.map((stage) => (
                    <li key={stage.label} className="space-y-1.5">
                      <div className="tabular-nums flex items-baseline justify-between text-xs">
                        <span className="font-medium text-ink">
                          {stage.label}
                        </span>
                        <span className="text-ink-secondary">
                          {stage.count} ({stage.pct} %)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-surface-hover">
                        <div
                          className="h-full bg-accent"
                          style={{ width: `${stage.pct}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Features section — 2x2 flat hairline grid */}
        <section
          id="fonctionnalites"
          className="border-t border-hairline bg-subtle"
        >
          <div className="mx-auto max-w-[1120px] px-4 py-16 lg:px-8 lg:py-24">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Ce que fait Halden au quotidien
              </h2>
              <p className="text-sm text-ink-secondary sm:text-base">
                Quatre fonctions utiles sur le terrain, sans surcharge ni
                automatisation intrusive.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 border-t border-hairline md:grid-cols-2">
              {FEATURES.map((feature, idx) => {
                const isRightCol = idx % 2 === 1;
                const isSecondRow = idx >= 2;
                return (
                  <article
                    key={feature.title}
                    className={`border-b border-hairline py-7 ${
                      isRightCol ? "md:border-l md:pl-8" : "md:pr-8"
                    } ${isSecondRow ? "" : ""}`}
                  >
                    <h3 className="font-display text-lg font-bold text-ink">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works — editorial 2-column hairline stack */}
        <section id="fonctionnement" className="border-t border-hairline">
          <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-10 px-4 py-16 lg:grid-cols-12 lg:px-8 lg:py-24">
            <div className="space-y-3 lg:col-span-5">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Comment s&apos;utilise Halden
              </h2>
              <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
                Un flux pensé pour tenir en une main sur téléphone après une
                visite ou un appel, puis se lire sur grand écran le soir.
              </p>
            </div>

            <ol className="divide-y divide-hairline border-y border-hairline lg:col-span-7">
              {WORKFLOW_STEPS.map((step) => (
                <li key={step.title} className="py-6">
                  <h3 className="font-display text-base font-bold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* FAQ section */}
        <section id="faq" className="border-t border-hairline bg-subtle">
          <div className="mx-auto max-w-[1120px] px-4 py-16 lg:px-8 lg:py-24">
            <div className="max-w-2xl space-y-2 pb-8">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Questions fréquentes
              </h2>
              <p className="text-sm text-ink-secondary sm:text-base">
                Réponses directes sur le fonctionnement, le mode hors-ligne et
                la confidentialité de vos données.
              </p>
            </div>

            <LandingFaq />
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-t border-hairline">
          <div className="mx-auto flex max-w-[1120px] flex-col items-start justify-between gap-6 px-4 py-16 sm:flex-row sm:items-center lg:px-8 lg:py-20">
            <div className="max-w-xl space-y-2">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Accédez à votre espace Halden
              </h2>
              <p className="text-sm text-ink-secondary sm:text-base">
                Connectez-vous pour enregistrer vos contacts du jour et suivre
                vos relances sur mobile comme sur ordinateur.
              </p>
            </div>
            <Link
              href={primaryHref}
              className="btn-primary inline-flex min-h-11 shrink-0 items-center rounded-md px-5 text-sm font-medium"
            >
              {primaryLabel}
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-hairline bg-subtle">
        <div className="mx-auto flex max-w-[1120px] flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center lg:px-8">
          <div className="inline-flex items-center gap-2 font-medium text-ink">
            <HaldenLogo size={16} />
            <span>Halden</span>
          </div>
          <p>
            Application open source sous licence MIT, conçue pour
            l&apos;auto-hébergement.
          </p>
        </div>
      </footer>
    </div>
  );
}
