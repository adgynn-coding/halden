"use client";

import { IconAlertTriangle, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { ProspectRow } from "@/db/schema";
import {
  CHANNEL_LABELS,
  CHANNELS,
  STATUS_LABELS,
  STATUSES,
  type Channel,
  type ProspectStatus,
} from "@/lib/prospects/constants";

type DuplicateMatch = {
  id: string;
  name: string;
  businessType: string;
  status: string;
};

type FieldErrors = Partial<Record<string, string[]>>;

export function ProspectForm({
  initialProspect,
  defaultFollowUpDate,
}: {
  initialProspect?: ProspectRow;
  defaultFollowUpDate: string;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialProspect);

  const [name, setName] = useState(initialProspect?.name ?? "");
  const [phone, setPhone] = useState(initialProspect?.phone ?? "");
  const [businessType, setBusinessType] = useState(
    initialProspect?.businessType ?? "",
  );
  const [channel, setChannel] = useState<Channel>(
    (initialProspect?.channel as Channel) ?? "visit",
  );
  const [status, setStatus] = useState<ProspectStatus>(
    (initialProspect?.status as ProspectStatus) ?? "contacted",
  );
  const [followUpDate, setFollowUpDate] = useState(
    initialProspect?.followUpDate ?? (isEditing ? "" : defaultFollowUpDate),
  );
  const [problemNote, setProblemNote] = useState(
    initialProspect?.problemNote ?? "",
  );

  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Debounced duplicate phone check against the database
  useEffect(() => {
    const trimmed = phone.trim();
    if (trimmed.length < 8) {
      setDuplicates([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ checkPhone: trimmed });
        if (initialProspect?.id) {
          params.set("excludeId", initialProspect.id);
        }
        const res = await fetch(`/api/prospects?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { matches?: DuplicateMatch[] };
        setDuplicates(data.matches ?? []);
      } catch {
        // Ignore aborted or transient lookup errors while typing
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [phone, initialProspect?.id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const endpoint = isEditing
        ? `/api/prospects/${initialProspect!.id}`
        : "/api/prospects";
      const method = isEditing ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          businessType,
          channel,
          status,
          followUpDate: followUpDate || null,
          problemNote,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        fieldErrors?: FieldErrors;
      } | null;

      if (!response.ok) {
        setFormError(
          payload?.error ??
            "Impossible d'enregistrer ce prospect. Vos valeurs saisies sont conservées.",
        );
        if (payload?.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        return;
      }

      router.push("/prospects");
      router.refresh();
    } catch {
      setFormError(
        "Connexion interrompue. Vos valeurs saisies restent affichées ; réessayez dès que le réseau revient.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!initialProspect) return;
    setDeleting(true);
    setFormError(null);

    try {
      const response = await fetch(`/api/prospects/${initialProspect.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setFormError("Impossible de supprimer ce prospect pour le moment.");
        return;
      }
      router.push("/prospects");
      router.refresh();
    } catch {
      setFormError("Erreur réseau lors de la suppression.");
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6" noValidate>
      {formError ? (
        <div
          role="alert"
          className="border-l-2 border-danger py-1 pl-3 text-sm font-medium text-danger"
        >
          {formError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-medium text-ink">
            Nom du prospect ou de l&apos;entreprise
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. Pharmacie du Plateau"
            className="min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink placeholder:text-ink-muted"
          />
          {fieldErrors.name?.[0] ? (
            <p className="text-xs font-medium text-danger">
              {fieldErrors.name[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="phone" className="block text-sm font-medium text-ink">
            Téléphone (10 chiffres Côte d&apos;Ivoire)
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Ex. 07 01 02 03 04"
            className="tabular-nums min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink placeholder:text-ink-muted"
          />
          {fieldErrors.phone?.[0] ? (
            <p className="text-xs font-medium text-danger">
              {fieldErrors.phone[0]}
            </p>
          ) : null}
          {duplicates.length > 0 ? (
            <div
              role="status"
              className="flex items-start gap-2 border-l-2 border-warning py-1 pl-2.5 text-xs text-warning"
            >
              <IconAlertTriangle
                size={16}
                stroke={1.5}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">
                  Ce numéro existe déjà dans vos prospects :
                </p>
                <ul className="mt-0.5 space-y-0.5">
                  {duplicates.map((match) => (
                    <li key={match.id}>
                      <Link
                        href={`/prospects/${match.id}`}
                        className="underline"
                      >
                        {match.name} ({match.businessType})
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="businessType"
            className="block text-sm font-medium text-ink"
          >
            Type d&apos;activité
          </label>
          <input
            id="businessType"
            name="businessType"
            type="text"
            required
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value)}
            placeholder="Ex. Restaurant, Salon de coiffure"
            className="min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink placeholder:text-ink-muted"
          />
          {fieldErrors.businessType?.[0] ? (
            <p className="text-xs font-medium text-danger">
              {fieldErrors.businessType[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="channel"
            className="block text-sm font-medium text-ink"
          >
            Canal de premier contact
          </label>
          <select
            id="channel"
            name="channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value as Channel)}
            className="min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink"
          >
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {CHANNEL_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="status"
            className="block text-sm font-medium text-ink"
          >
            Statut actuel
          </label>
          <select
            id="status"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProspectStatus)}
            className="min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="followUpDate"
            className="block text-sm font-medium text-ink"
          >
            Date de relance
          </label>
          <input
            id="followUpDate"
            name="followUpDate"
            type="date"
            value={followUpDate}
            onChange={(e) => setFollowUpDate(e.target.value)}
            className="tabular-nums min-h-11 w-full rounded-md border border-hairline bg-subtle px-3 text-ink"
          />
          {fieldErrors.followUpDate?.[0] ? (
            <p className="text-xs font-medium text-danger">
              {fieldErrors.followUpDate[0]}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="problemNote"
          className="block text-sm font-medium text-ink"
        >
          Problème évoqué par le prospect
        </label>
        <textarea
          id="problemNote"
          name="problemNote"
          rows={4}
          value={problemNote}
          onChange={(e) => setProblemNote(e.target.value)}
          placeholder="Notez ce que le prospect a dit pendant l'échange."
          className="w-full rounded-md border border-hairline bg-subtle p-3 text-ink placeholder:text-ink-muted"
        />
        {fieldErrors.problemNote?.[0] ? (
          <p className="text-xs font-medium text-danger">
            {fieldErrors.problemNote[0]}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary min-h-11 rounded-md px-5 text-sm font-medium disabled:opacity-60"
          >
            {submitting
              ? "Enregistrement..."
              : isEditing
                ? "Enregistrer les modifications"
                : "Enregistrer le prospect"}
          </button>
          <Link
            href="/prospects"
            className="btn-secondary inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium"
          >
            Annuler
          </Link>
        </div>

        {isEditing ? (
          confirmingDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-danger">
                Confirmer la suppression ?
              </span>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="min-h-11 rounded-md border border-danger px-3 text-xs font-medium text-danger"
              >
                {deleting ? "Suppression..." : "Oui, supprimer"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="btn-secondary min-h-11 rounded-md px-3 text-xs font-medium"
              >
                Non
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-danger"
            >
              <IconTrash size={18} stroke={1.5} aria-hidden="true" />
              <span>Supprimer</span>
            </button>
          )
        ) : null}
      </div>
    </form>
  );
}
