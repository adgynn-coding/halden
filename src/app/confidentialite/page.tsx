import type { Metadata } from "next";
import Link from "next/link";
import { HaldenLogo } from "@/components/halden-logo";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Confidentialité et RGPD — Halden",
  description:
    "Politique de confidentialité, RGPD et conformité protection des données de Halden.",
};

export default function ConfidentialitePage() {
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
            Politique de confidentialité et RGPD
          </h1>
          <p className="mt-2 text-xs text-ink-muted">
            Dernière mise à jour : 13 décembre 2026
          </p>
        </header>

        <div className="divide-y divide-hairline text-sm leading-relaxed text-ink-secondary">
          <section className="space-y-2 py-6">
            <h2 className="font-display text-base font-bold text-ink">
              Principe de minimisation des données
            </h2>
            <p>
              Halden ne collecte que les informations strictement nécessaires au
              suivi de votre prospection :
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Compte utilisateur : nom, adresse e-mail et empreinte chiffrée
                du mot de passe (PBKDF2-SHA-256).
              </li>
              <li>
                Fiches prospects : nom, numéro de téléphone, activité, canal,
                statut, note sur le besoin évoqué et date de relance.
              </li>
              <li>
                Notifications push (optionnelles) : endpoint HTTPS et clés
                publiques de chiffrement de votre navigateur, supprimés dès que
                vous désactivez les rappels.
              </li>
            </ul>
          </section>

          <section className="space-y-2 py-6">
            <h2 className="font-display text-base font-bold text-ink">
              Stockage, cookies et mode hors-ligne
            </h2>
            <p>
              Les données de votre instance sont enregistrées dans votre base
              PostgreSQL (Neon) et servies via Cloudflare Workers. Halden
              n&apos;utilise aucun cookie publicitaire, aucun traceur tiers et
              aucune analyse comportementale. Seul un cookie de session
              technique est créé lors de la connexion. En mode hors-ligne, une
              copie locale est stockée dans IndexedDB sur votre appareil et
              effacée automatiquement à la déconnexion.
            </p>
          </section>

          <section className="space-y-2 py-6">
            <h2 className="font-display text-base font-bold text-ink">
              Vos droits (RGPD et Loi ivoirienne n° 2013-450)
            </h2>
            <p>
              Conformément au Règlement Général sur la Protection des Données
              (RGPD — UE 2016/679) et à la loi ivoirienne n° 2013-450 relative à
              la protection des données à caractère personnel (supervisée par
              l&apos;ARTCI), toute personne dispose d&apos;un droit
              d&apos;accès, de rectification, de portabilité et
              d&apos;effacement.
            </p>
            <p>
              Dans Halden, vous pouvez modifier ou supprimer définitivement
              n&apos;importe quelle fiche prospect depuis son écran de détail,
              et exporter l&apos;intégralité de vos données au format CSV depuis
              la page Paramètres. En cas d&apos;auto-hébergement,
              l&apos;opérateur de l&apos;instance agit en qualité de responsable
              du traitement de sa propre base.
            </p>
          </section>

          <section className="space-y-2 py-6">
            <h2 className="font-display text-base font-bold text-ink">
              Sécurité
            </h2>
            <p>
              Toutes les routes de données exigent une session authentifiée et
              une validation serveur. Les notifications push sont chiffrées de
              bout en bout (RFC 8291 / AES-128-GCM) avant transmission aux
              services push des navigateurs.
            </p>
          </section>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 border-t border-hairline pt-6 text-xs text-ink-secondary">
          <Link href="/cgu" className="underline underline-offset-4">
            Voir les Conditions Générales d&apos;Utilisation
          </Link>
        </div>
      </main>
    </div>
  );
}
