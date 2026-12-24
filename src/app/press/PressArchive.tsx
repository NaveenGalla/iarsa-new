"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import {
  SCOPE_LABELS,
  type PressCategory,
  type PressItem,
  type PressScope,
  pressActionLabel,
} from "@/data/press";

type CategoryFilter = "all" | PressCategory;
type ScopeFilter = "all" | PressScope;

const CATEGORY_LABELS: Record<PressCategory, string> = {
  press: "Press",
  official: "Official record",
  media: "Video",
};

const SCOPE_ORDER: { id: PressScope; label: string }[] = [
  { id: "local", label: "Local (Vizag)" },
  { id: "state", label: "State (AP)" },
  { id: "national", label: "National" },
  { id: "international", label: "International" },
];

const COACH_ORDER = [
  "Seelam Lakshman",
  "Simhadri",
  "Venu Vardhan",
  "Mani",
  "K V M Manohar",
];

function sortChronologically(items: PressItem[]): PressItem[] {
  return [...items].sort((a, b) => {
    if (a.year !== null && b.year !== null) return b.year - a.year;
    if (a.year !== null) return -1;
    if (b.year !== null) return 1;
    return 0;
  });
}

export function PressArchive({ items }: { items: PressItem[] }) {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [scope, setScope] = useState<ScopeFilter>("all");
  const [coach, setCoach] = useState<string>("all");

  const coaches = useMemo(() => {
    const present = new Set<string>();
    items.forEach((item) => item.coaches?.forEach((c) => present.add(c)));
    const ordered = COACH_ORDER.filter((name) => present.has(name));
    present.forEach((name) => {
      if (!ordered.includes(name)) ordered.push(name);
    });
    return ordered;
  }, [items]);

  // Read optional ?coach=<name> from URL without needing a Suspense boundary
  // for static export.
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("coach");
    if (param && coaches.includes(param)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCoach(param);
    }
  }, [coaches]);

  const categoryCounts = useMemo(
    () => ({
      all: items.length,
      press: items.filter((item) => item.category === "press").length,
      official: items.filter((item) => item.category === "official").length,
      media: items.filter((item) => item.category === "media").length,
    }),
    [items],
  );

  const scopeCounts = useMemo(
    () => ({
      local: items.filter((item) => item.scope === "local").length,
      state: items.filter((item) => item.scope === "state").length,
      national: items.filter((item) => item.scope === "national").length,
      international: items.filter((item) => item.scope === "international").length,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    const list = items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (scope !== "all" && item.scope !== scope) return false;
      if (coach !== "all" && !item.coaches?.includes(coach)) return false;
      return true;
    });
    return sortChronologically(list);
  }, [items, category, scope, coach]);

  const isFiltered = category !== "all" || scope !== "all" || coach !== "all";

  const resetFilters = () => {
    setCategory("all");
    setScope("all");
    setCoach("all");
  };

  const categoryTabs: { id: CategoryFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: categoryCounts.all },
    { id: "press", label: "News & press", count: categoryCounts.press },
    { id: "official", label: "Official records", count: categoryCounts.official },
    { id: "media", label: "Video archive", count: categoryCounts.media },
  ];

  return (
    <div className="prArchive">
      <div className="prControls">
        <div className="prTabRow" role="group" aria-label="Filter by type">
          {categoryTabs.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`prTab${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setCategory(tab.id)}
              >
                {tab.label}
                <span>{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="prScopeRow" role="group" aria-label="Filter by level">
          <span className="prFilterLabel">Level:</span>
          <button
            type="button"
            className={`prPill${scope === "all" ? " is-active" : ""}`}
            aria-pressed={scope === "all"}
            onClick={() => setScope("all")}
          >
            All levels
          </button>
          {SCOPE_ORDER.map(({ id, label }) => {
            const active = scope === id;
            return (
              <button
                key={id}
                type="button"
                className={`prPill${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setScope(active ? "all" : id)}
              >
                {label} <span className="prPillCount">{scopeCounts[id]}</span>
              </button>
            );
          })}
        </div>

        <div className="prCoachRow" role="group" aria-label="Filter by coach">
          <span className="prFilterLabel">Coach:</span>
          <button
            type="button"
            className={`prPill${coach === "all" ? " is-active" : ""}`}
            aria-pressed={coach === "all"}
            onClick={() => setCoach("all")}
          >
            All coaches
          </button>
          {coaches.map((name) => {
            const active = coach === name;
            return (
              <button
                key={name}
                type="button"
                className={`prPill${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setCoach(active ? "all" : name)}
              >
                {name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="prStatusBar">
        <p className="prStatus" aria-live="polite">
          Showing <strong>{filtered.length}</strong> of {items.length} records
          {scope !== "all" ? ` · ${SCOPE_LABELS[scope]}` : ""}
          {coach !== "all" ? ` · Filtered by ${coach}` : ""}
          {category !== "all"
            ? ` · ${categoryTabs.find((t) => t.id === category)?.label}`
            : ""}
        </p>
        {isFiltered && (
          <button type="button" className="prClear" onClick={resetFilters}>
            <RotateCcw size={13} aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="prEmpty">
          <h3>No matching records</h3>
          <p>
            No coverage or official records match this combination of filters.
          </p>
          <button type="button" className="btn" onClick={resetFilters}>
            Show all {items.length} records
          </button>
        </div>
      ) : (
        <ol className="prList">
          {filtered.map((item) => (
            <li key={item.id} className="prRow">
              <div className="prRowYear">{item.yearLabel}</div>
              <div className="prRowBody">
                <div className="prRowMeta">
                  <span className={`prCat prCat--${item.category}`}>
                    {CATEGORY_LABELS[item.category]}
                  </span>
                  <span className={`prScope prScope--${item.scope}`}>
                    {SCOPE_LABELS[item.scope]}
                  </span>
                  <span className="prRowSource">{item.sourceLabel}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                {item.coaches && item.coaches.length > 0 && (
                  <div className="prRowTags" aria-label="Related coaches">
                    {item.coaches.map((name) => (
                      <button
                        key={name}
                        type="button"
                        className={`prCoachTag${coach === name ? " is-active" : ""}`}
                        onClick={() => setCoach(name)}
                        title={`Filter archive by ${name}`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="prRowAction">
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${pressActionLabel(item)}: ${item.title} (${item.sourceLabel}, opens in new tab)`}
                  >
                    {pressActionLabel(item)}
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="prArchivedBadge">
                    {item.archivedNote ?? "Archived record"}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
