"use client";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section
      role="alert"
      className="max-w-xl border-y border-hairline py-8"
    >
      <h2 className="font-display text-lg font-bold text-danger">
        Erreur de chargement
      </h2>
      <p className="mt-1.5 text-sm text-ink-secondary">
        Impossible de charger vos données. Vérifiez votre connexion.
      </p>
      <div className="mt-5">
        <button
          type="button"
          onClick={reset}
          className="btn-primary min-h-11 rounded-md px-4 text-sm font-medium"
        >
          Réessayer
        </button>
      </div>
    </section>
  );
}
