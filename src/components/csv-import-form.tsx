"use client";

import { IconDownload, IconUpload } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ChangeEvent } from "react";
import {
  CHANNEL_LABELS,
  STATUS_LABELS,
} from "@/lib/prospects/constants";
import {
  parseProspectsCsv,
  SAMPLE_CSV_TEMPLATE,
  type CsvParseResult,
} from "@/lib/prospects/csv";
import { formatPhoneDisplay } from "@/lib/prospects/phone";

export function CsvImportForm({
  existingPhones,
}: {
  existingPhones: string[];
}) {
  const router = useRouter();
  const existingPhoneSet = useMemo(
    () => new Set(existingPhones),
    [existingPhones],
  );

  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);

  const parsed: CsvParseResult | null = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseProspectsCsv(rawText);
  }, [rawText]);

  const stats = useMemo(() => {
    if (!parsed) return null;
    let duplicateCount = 0;
    let importableCount = 0;
    for (const row of parsed.rows) {
      const isDup = row.duplicateInFile || existingPhoneSet.has(row.phone);
      if (isDup) duplicateCount += 1;
      if (!skipDuplicates || !isDup) importableCount += 1;
    }
    return {
      validCount: parsed.rows.length,
      duplicateCount,
      errorCount: parsed.errors.length,
      importableCount,
    };
  }, [parsed, existingPhoneSet, skipDuplicates]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setSummary(null);
    setFileName(file.name);
    const content = await file.text();
    setRawText(content);
  };

  const handleDownloadSample = () => {
    const blob = new Blob([`\uFEFF${SAMPLE_CSV_TEMPLATE}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "modele-halden-fictif.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async () => {
    if (!parsed || parsed.rows.length === 0) return;
    setImporting(true);
    setError(null);
    setSummary(null);

    try {
      const response = await fetch("/api/prospects/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skipDuplicates,
          rows: parsed.rows.map((r) => ({
            name: r.name,
            phone: r.phone,
            businessType: r.businessType,
            channel: r.channel,
            status: r.status,
            problemNote: r.problemNote,
            followUpDate: r.followUpDate,
          })),
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        importedCount?: number;
        skippedDuplicates?: number;
        error?: string;
      } | null;

      if (!response.ok) {
        setError(payload?.error ?? "Échec de l'import CSV.");
        return;
      }

      const imported = payload?.importedCount ?? 0;
      const skipped = payload?.skippedDuplicates ?? 0;
      setSummary(
        `${imported} importé(s)${skipped > 0 ? `, ${skipped} doublon(s) ignoré(s)` : ""}.`,
      );
      router.refresh();
    } catch {
      setError("Réseau indisponible. Réessayez.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-5">
        <p className="text-sm text-ink-secondary">
          Colonnes reconnues : Nom, Téléphone, Activité, Canal, Statut,
          Problème, Relance. Séparateur <code className="text-ink">,</code> ou{" "}
          <code className="text-ink">;</code>.
        </p>
        <button
          type="button"
          onClick={handleDownloadSample}
          className="btn-secondary inline-flex min-h-11 items-center gap-2 rounded-md px-3.5 text-sm font-medium"
        >
          <IconDownload size={18} stroke={1.5} aria-hidden="true" />
          <span>Modèle fictif CSV</span>
        </button>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="csv-file"
            className="btn-secondary inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-4 text-sm font-medium"
          >
            <IconUpload size={18} stroke={1.5} aria-hidden="true" />
            <span>{fileName ? fileName : "Choisir un fichier .csv"}</span>
          </label>
          <input
            id="csv-file"
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only"
          />
          {rawText ? (
            <button
              type="button"
              onClick={() => {
                setRawText("");
                setFileName(null);
                setError(null);
                setSummary(null);
              }}
              className="btn-secondary min-h-11 rounded-md px-3 text-sm font-medium"
            >
              Vider
            </button>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="csv-paste"
            className="block text-sm font-medium text-ink"
          >
            Ou coller le contenu CSV
          </label>
          <textarea
            id="csv-paste"
            rows={5}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setError(null);
              setSummary(null);
            }}
            placeholder="Nom;Téléphone;Activité;Canal;Statut;Problème;Relance"
            className="w-full rounded-md border border-hairline bg-subtle p-3 font-mono text-xs text-ink placeholder:text-ink-muted"
          />
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="border-l-2 border-danger py-1 pl-3 text-sm font-medium text-danger"
        >
          {error}
        </p>
      ) : null}

      {summary ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-success py-1 pl-3 text-sm font-medium text-success"
        >
          <span>{summary}</span>
          <Link
            href="/prospects"
            className="btn-secondary inline-flex min-h-11 items-center rounded-md px-3.5 text-sm font-medium text-ink"
          >
            Voir les prospects
          </Link>
        </div>
      ) : null}

      {parsed && stats ? (
        <div className="space-y-5 border-t border-hairline pt-5">
          <div className="grid grid-cols-3 border-y border-hairline">
            <div className="py-4 pr-3">
              <p className="text-xs text-ink-muted">Valides</p>
              <p className="tabular-nums mt-1 font-display text-2xl font-bold text-ink">
                {stats.validCount}
              </p>
            </div>
            <div className="border-l border-hairline py-4 pl-4 pr-3">
              <p className="text-xs text-ink-muted">Doublons</p>
              <p className="tabular-nums mt-1 font-display text-2xl font-bold text-warning">
                {stats.duplicateCount}
              </p>
            </div>
            <div className="border-l border-hairline py-4 pl-4">
              <p className="text-xs text-ink-muted">Erreurs</p>
              <p className="tabular-nums mt-1 font-display text-2xl font-bold text-danger">
                {stats.errorCount}
              </p>
            </div>
          </div>

          {parsed.errors.length > 0 ? (
            <div className="space-y-1 border-l-2 border-danger pl-3 text-xs text-danger">
              <p className="font-medium">Lignes ignorées :</p>
              <ul className="space-y-0.5">
                {parsed.errors.slice(0, 10).map((err) => (
                  <li key={`${err.line}-${err.reason}`}>
                    Ligne {err.line} : {err.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {parsed.rows.length > 0 ? (
            <>
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span>Ignorer les numéros déjà enregistrés</span>
              </label>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-hairline text-ink-muted">
                      <th className="py-2 pr-3 font-medium">Nom</th>
                      <th className="py-2 pr-3 font-medium">Téléphone</th>
                      <th className="py-2 pr-3 font-medium">Canal</th>
                      <th className="py-2 pr-3 font-medium">Statut</th>
                      <th className="py-2 font-medium">État</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {parsed.rows.slice(0, 15).map((row) => {
                      const isDup =
                        row.duplicateInFile || existingPhoneSet.has(row.phone);
                      return (
                        <tr key={`${row.line}-${row.phone}`}>
                          <td className="py-2.5 pr-3 font-medium text-ink">
                            {row.name}
                          </td>
                          <td className="tabular-nums py-2.5 pr-3 text-ink-secondary">
                            {formatPhoneDisplay(row.phone)}
                          </td>
                          <td className="py-2.5 pr-3 text-ink-secondary">
                            {CHANNEL_LABELS[row.channel]}
                          </td>
                          <td className="py-2.5 pr-3 text-ink-secondary">
                            {STATUS_LABELS[row.status]}
                          </td>
                          <td
                            className={`py-2.5 font-medium ${
                              isDup ? "text-warning" : "text-success"
                            }`}
                          >
                            {isDup ? "Doublon" : "Prêt"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {parsed.rows.length > 15 ? (
                  <p className="mt-2 text-xs text-ink-muted">
                    Aperçu limité aux 15 premières lignes sur{" "}
                    {parsed.rows.length}.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={importing || stats.importableCount === 0}
                  onClick={handleImport}
                  className="btn-primary min-h-11 rounded-md px-5 text-sm font-medium disabled:opacity-60"
                >
                  {importing
                    ? "Import en cours..."
                    : `Importer (${stats.importableCount})`}
                </button>
                <Link
                  href="/prospects"
                  className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
                >
                  Annuler
                </Link>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
