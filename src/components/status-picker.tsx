"use client";

import { IconCheck } from "@tabler/icons-react";
import { useRef } from "react";
import {
  getStatusGroup,
  isLostStatus,
  STATUS_GROUP_DEFAULT_STATUS,
  STATUS_GROUPS,
  STATUS_LABELS,
  type ProspectStatus,
  type StatusGroupId,
} from "@/lib/prospects/constants";

/**
 * Two-level flat Operate-mode status picker:
 * Level 1 selects one of the 4 distinct prospecting phases;
 * Level 2 displays only the concrete contexts belonging to that phase.
 */
export function StatusPicker({
  value,
  onChange,
  error,
}: {
  value: ProspectStatus;
  onChange: (nextStatus: ProspectStatus) => void;
  error?: string;
}) {
  const activeGroup = getStatusGroup(value);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleGroupSelect = (groupId: StatusGroupId) => {
    if (groupId === activeGroup.id) return;
    onChange(STATUS_GROUP_DEFAULT_STATUS[groupId]);
  };

  const handleGroupKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % STATUS_GROUPS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + STATUS_GROUPS.length) % STATUS_GROUPS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = STATUS_GROUPS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = STATUS_GROUPS[nextIndex];
      handleGroupSelect(target.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <fieldset className="space-y-3 border-y border-hairline py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <legend className="text-sm font-medium text-ink">
          Phase et statut
        </legend>
        <span className="text-xs text-ink-muted">
          {activeGroup.label} — {STATUS_LABELS[value]}
        </span>
      </div>

      {/* Level 1: 4 separated phase tabs */}
      <div
        role="tablist"
        aria-label="Phase du prospect"
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
      >
        {STATUS_GROUPS.map((group, index) => {
          const isActive = group.id === activeGroup.id;
          return (
            <button
              key={group.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => handleGroupSelect(group.id)}
              onKeyDown={(event) => handleGroupKeyDown(event, index)}
              className={`min-h-11 rounded-md border px-3 py-2 text-left text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] sm:text-center ${
                isActive
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-hairline bg-subtle text-ink-secondary hover:bg-surface-hover hover:text-ink"
              }`}
            >
              {group.label}
            </button>
          );
        })}
      </div>

      {/* Level 2: Concrete contexts inside the selected phase */}
      <div
        role="radiogroup"
        aria-label={`Statut dans ${activeGroup.label}`}
        className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2"
      >
        {activeGroup.statuses.map((statusOption) => {
          const isSelected = value === statusOption;
          const isSold = statusOption === "sold";
          const isLost = isLostStatus(statusOption);

          const selectedClasses = isSold
            ? "border-success bg-subtle text-success font-medium"
            : isLost
              ? "border-danger bg-subtle text-danger font-medium"
              : "border-accent bg-surface-hover text-ink font-medium";

          return (
            <button
              key={statusOption}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(statusOption)}
              className={`flex min-h-11 items-center justify-between gap-2 rounded-md border px-3.5 py-2 text-left text-sm transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] ${
                isSelected
                  ? selectedClasses
                  : "border-hairline bg-canvas text-ink-secondary hover:bg-surface-hover hover:text-ink"
              }`}
            >
              <span>{STATUS_LABELS[statusOption]}</span>
              {isSelected ? (
                <IconCheck
                  size={16}
                  stroke={1.5}
                  className="shrink-0"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {error ? <p className="text-xs font-medium text-danger">{error}</p> : null}
    </fieldset>
  );
}
