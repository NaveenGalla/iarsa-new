"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Search, X, ZoomIn } from "lucide-react";
import type {
  DisciplineResult,
  MedalKind,
  NationalsPoster,
} from "@/data/achievements";

const MEDAL_FILTERS: ("All" | MedalKind)[] = ["All", "Gold", "Silver", "Bronze"];

export function NationalsResultsClient({
  disciplines,
  posters,
}: {
  disciplines: DisciplineResult[];
  posters: NationalsPoster[];
}) {
  const [selectedDisc, setSelectedDisc] = useState<string>("All");
  const [selectedMedal, setSelectedMedal] = useState<"All" | MedalKind>("All");
  const [query, setQuery] = useState("");
  const [lightboxPoster, setLightboxPoster] = useState<NationalsPoster | null>(
    null,
  );

  useEffect(() => {
    if (!lightboxPoster) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxPoster(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxPoster]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredDisciplines = useMemo(() => {
    return disciplines
      .filter(
        (d) => selectedDisc === "All" || d.discipline === selectedDisc,
      )
      .map((d) => {
        const filteredGroups = d.age_groups
          .map((ag) => {
            if (d.type === "individual") {
              const results = ag.results.filter((r) => {
                const medalOk =
                  selectedMedal === "All" || r.medal === selectedMedal;
                const queryOk =
                  !normalizedQuery ||
                  r.name.toLowerCase().includes(normalizedQuery);
                return medalOk && queryOk;
              });
              return { ...ag, results };
            }

            const units = (ag.medal_units ?? []).filter((u) => {
              const medalOk =
                selectedMedal === "All" || u.medal === selectedMedal;
              const queryOk =
                !normalizedQuery ||
                u.members.some((m) =>
                  m.name.toLowerCase().includes(normalizedQuery),
                );
              return medalOk && queryOk;
            });
            return { ...ag, medal_units: units };
          })
          .filter((ag) =>
            d.type === "individual"
              ? ag.results.length > 0
              : (ag.medal_units?.length ?? 0) > 0,
          );

        return { ...d, age_groups: filteredGroups };
      })
      .filter((d) => d.age_groups.length > 0);
  }, [disciplines, normalizedQuery, selectedDisc, selectedMedal]);

  const matchedMedalCount = useMemo(() => {
    let count = 0;
    for (const d of filteredDisciplines) {
      for (const ag of d.age_groups) {
        count +=
          d.type === "individual"
            ? ag.results.length
            : (ag.medal_units?.length ?? 0);
      }
    }
    return count;
  }, [filteredDisciplines]);

  return (
    <>
      <section className="achSection" aria-labelledby="official-posters">
        <div className="achSectionHead">
          <div>
            <span className="kicker">
              <i />
              Verified Souvenirs
            </span>
            <h2 id="official-posters">
              Official <em>posters.</em>
            </h2>
          </div>
          <p className="achSectionNote">
            Click either official academy poster to inspect full resolution.
          </p>
        </div>

        <div className="natPostersGrid">
          {posters.map((poster) => (
            <button
              key={poster.id}
              type="button"
              className="natPosterBtn"
              onClick={() => setLightboxPoster(poster)}
            >
              <div className="natPosterThumbWrap">
                <Image src={poster.image} alt={poster.alt} loading="lazy" />
                <span className="natPosterZoomTag">
                  <ZoomIn size={13} /> View full poster
                </span>
              </div>
              <div className="natPosterCaption">
                <strong>{poster.title}</strong>
                <span>{poster.caption}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="achSection" aria-labelledby="results-by-discipline">
        <div className="achSectionHead">
          <div>
            <span className="kicker">
              <i />
              All 8 Disciplines
            </span>
            <h2 id="results-by-discipline">
              Results by <em>discipline.</em>
            </h2>
          </div>
          <p className="achSectionNote">
            Medal totals count each team or pair medal once ({matchedMedalCount}{" "}
            matching {matchedMedalCount === 1 ? "medal" : "medals"} shown).
          </p>
        </div>

        <div className="natToolbar">
          <div className="natToolbarTop">
            <div className="natSearchWrap">
              <Search size={15} />
              <label htmlFor="skater-search" className="sr-only">
                Search skater name
              </label>
              <input
                id="skater-search"
                type="text"
                placeholder="Search skater name…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="natFilterPills" role="group" aria-label="Filter by medal">
              {MEDAL_FILTERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`natFilterBtn ${selectedMedal === m ? "active" : ""}`}
                  onClick={() => setSelectedMedal(m)}
                >
                  {m === "All" ? "All Medals" : m}
                </button>
              ))}
            </div>
          </div>

          <div className="natFilterPills" role="group" aria-label="Filter by discipline">
            <button
              type="button"
              className={`natFilterBtn ${selectedDisc === "All" ? "active" : ""}`}
              onClick={() => setSelectedDisc("All")}
            >
              All ({disciplines.length})
            </button>
            {disciplines.map((d) => (
              <button
                key={d.discipline}
                type="button"
                className={`natFilterBtn ${
                  selectedDisc === d.discipline ? "active" : ""
                }`}
                onClick={() => setSelectedDisc(d.discipline)}
              >
                {d.discipline} ({d.medals.total})
              </button>
            ))}
          </div>
        </div>

        {filteredDisciplines.length === 0 ? (
          <div className="natEmpty">
            <p>
              No skaters or medals matched your current filter.{" "}
              <button
                type="button"
                className="textLink"
                onClick={() => {
                  setSelectedDisc("All");
                  setSelectedMedal("All");
                  setQuery("");
                }}
              >
                Reset filters
              </button>
            </p>
          </div>
        ) : (
          <div className="natDisciplinesGrid">
            {filteredDisciplines.map((disc) => {
              const parts: string[] = [];
              if (disc.medals.gold) parts.push(`${disc.medals.gold} Gold`);
              if (disc.medals.silver) parts.push(`${disc.medals.silver} Silver`);
              if (disc.medals.bronze) parts.push(`${disc.medals.bronze} Bronze`);

              return (
                <article key={disc.discipline} className="natDiscCard">
                  <div className="natDiscHead">
                    <h3>{disc.discipline}</h3>
                    <span>
                      {disc.medals.total}{" "}
                      {disc.medals.total === 1 ? "medal" : "medals"} ·{" "}
                      {parts.join(", ")}
                    </span>
                  </div>

                  <div className="natDiscBody">
                    {disc.age_groups.map((ag, agIdx) => (
                      <div key={ag.age_group ?? `ag-${agIdx}`}>
                        <div className="natAgeLabel">
                          {ag.age_group ?? "Open / All Age"}
                        </div>

                        {disc.type === "individual" ? (
                          <div className="natRowList">
                            {ag.results.map((r) => (
                              <div
                                key={`${r.list_no}-${r.name}-${r.medal}`}
                                className="natResultRow"
                              >
                                <span className="natRowNum">{r.list_no}</span>
                                <span className="natRowName">{r.name}</span>
                                <span className="natRowGender">{r.gender}</span>
                                <span
                                  className={`natMedalTag ${r.medal.toLowerCase()}`}
                                >
                                  {r.medal}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="natRowList">
                            {(ag.medal_units ?? []).map((unit, uIdx) => (
                              <div
                                key={`${unit.medal}-${uIdx}`}
                                className="natUnitRow"
                              >
                                <div className="natUnitMembers">
                                  {unit.members.map((m) => (
                                    <span key={`${m.name}-${m.gender}`}>
                                      {m.name} <small>({m.gender})</small>
                                    </span>
                                  ))}
                                </div>
                                <span
                                  className={`natMedalTag ${unit.medal.toLowerCase()}`}
                                >
                                  {unit.medal}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {lightboxPoster && (
        <div
          className="natLightboxBackdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxPoster(null);
          }}
        >
          <div
            className="natLightboxDialog"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxPoster.title}
          >
            <button
              type="button"
              className="natLightboxClose"
              onClick={() => setLightboxPoster(null)}
              aria-label="Close poster view"
            >
              <X size={20} />
            </button>
            <Image src={lightboxPoster.image} alt={lightboxPoster.alt} />
            <div className="natLightboxFoot">
              <strong>{lightboxPoster.title}</strong> — {lightboxPoster.caption}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
