import { STATUS_GROUPS, STATUS_LABELS } from "@/lib/prospects/constants";

/**
 * Native <optgroup> status options shared across the prospect form,
 * quick follow-up updates, and the prospects filter bar.
 */
export function StatusSelectOptions() {
  return (
    <>
      {STATUS_GROUPS.map((group) => (
        <optgroup key={group.id} label={group.label}>
          {group.statuses.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}
