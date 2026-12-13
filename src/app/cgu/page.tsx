import type { Metadata } from "next";
import Link from "next/link";
import { HaldenLogo } from "@/components/halden-logo";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Conditions Générales d'Utilisation — Halden",
  description:
    "Conditions générales d'utilisation de l'application open source Halden.",
};

export default function CguPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-hairline bg-canvas pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-[60px] max-w-3xl items-center justify-between gap-4 px-4 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-ink"
          >
            <HaldenLogo size={22} />
            <span>Halden</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/"
              className="btn-secondary inline-flex min-h-11 items-center rounded-md px-3.5 text-sm font-medium"
            >
              Retour
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 lg:px-8">
        <header className="border-b border-hairline pb-6">
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Conditions Générales d&apos;Utilisation
          </h1>
          <p className="mt-2 text-xs text-ink-muted">
            Dernière mise à jour : 13 décembre 2026
          </p>
        </header>

        <div className="divide-y divide-hairline text-sm leading-relaxed text-ink-secondary">
          <section className="space-y-2 py-6">
            <h2 className="font-display text-base font-bold text-ink">
              Objet du service
            </h2>
            <p>
              Halden est un outil personnel de suivi de prospection distribué en
              open source sous licence MIT. Il permet d&apos;enregistrer des
              contacts professionnels, de planifier des relances manuelles et de
              suivre un entonnoir de conversion.
            </p>
          </section>

          <section className="space-y-2 py-6">
            <h2 className="font-display text-base font-bold text-ink">
              Accès et sécurité du compte
            </h2>
            <p>
              Chaque instance Halden est prévue pour un usage privé à compte
              unique (inscription publique fermée par défaut). L&apos;utilisateur
              est responsable de la confidentialité de son mot de passe et de la
              sécurisation de ses variables d&apos;environnement en cas
              d&apos;auto-hébergement.
            </p>
          </section>

          <section className="space-y-2 py-6">
            <h2 className="font-display text-base font-bold text-ink">
              Usage conforme de WhatsApp et des données prospects
            </h2>
            <p>
              Halden n&apos;envoie aucun message automatique et ne réalise aucun
              démarchage de masse. Les boutons WhatsApp ouvrent uniquement un
              lien officiel <code className="text-ink">wa.me</code> que
              l&apos;utilisateur déclenche volontairement. L&apos;utilisateur
              s&apos;engage à respecter la législation applicable aux contacts
              enregistrés et à supprimer toute personne qui en fait la demande.
            </p>
          </section>

          <section className="space-y-2 py-6">
            <h2 className="font-display text-base font-bold text-ink">
              Disponibilité et licence MIT
            </h2>
            <p>
              Le logiciel est fourni « en l&apos;état », sans garantie de
              disponibilité permanente ni de résultat commercial, conformément
              aux termes de la licence MIT. L&apos;utilisateur reste libre
              d&apos;exporter ses données en CSV à tout moment depuis les
              paramètres.
            </p>
          </section>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 border-t border-hairline pt-6 text-xs text-ink-secondary">
          <Link
            href="/confidentialite"
            className="underline underline-offset-4"
          >
            Voir la politique de confidentialité et RGPD
          </Link>
        </div>
      </main>
    </div>
  );
}
