import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 text-ink">
      <div className="w-full max-w-md border-y border-hairline py-8">
        <h1 className="font-display text-2xl font-bold text-ink">
          Page introuvable
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          La ressource demandée n&apos;existe pas ou a été supprimée.
        </p>
        <div className="mt-5">
          <Link
            href="/"
            className="btn-primary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
          >
            Retour aux relances
          </Link>
        </div>
      </div>
    </div>
  );
}
