import { pageMetadata } from "@/shared/seo";
import Link from "next/link";
import { ArrowRight, Award, ChevronRight, Trophy } from "lucide-react";
import {
  ACHIEVEMENTS_OVERVIEW,
  INTERNATIONAL_COMBINED,
  NATIONAL_COMBINED,
  NATIONALS_2026,
} from "@/data/achievements";
import "./achievements.css";

export const metadata = pageMetadata("/achievements");

export default function AchievementsPage() {
  const totals = ACHIEVEMENTS_OVERVIEW.lifetime_totals;
  const levels = ACHIEVEMENTS_OVERVIEW.by_level.lifetime;
  const years = ACHIEVEMENTS_OVERVIEW.by_year.lifetime;
  const nat = NATIONALS_2026;

  const maxLevel = Math.max(...levels.map((r) => r.medals), 1);
  const maxYear = Math.max(...years.map((r) => r.medals), 1);

  return (
    <div className="wrap achPage">
      <nav className="achBreadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <ChevronRight size={14} />
        <span aria-current="page">Achievements</span>
      </nav>

      <section className="achHero">
        <span className="achHeroEyebrow">
          <Trophy size={14} />
          Indian Amateur Roller Skating Academy · Visakhapatnam
        </span>
        <h1>Achievements</h1>
        <p className="achHeroSub">
          At the Indian Amateur Roller Skating Academy (IARSA), Visakhapatnam,
          our skaters train and compete from district championships to
          international events. Together they have earned{" "}
          <strong>{totals.medals} medals</strong> across 11 seasons.
        </p>

        <div className="achKpiGrid">
          <div className="achKpiCard highlight">
            <strong>{totals.medals.toLocaleString()}</strong>
            <span>Total Medals</span>
          </div>
          <div className="achKpiCard gold">
            <strong>{totals.gold.toLocaleString()}</strong>
            <span>Gold</span>
          </div>
          <div className="achKpiCard silver">
            <strong>{totals.silver.toLocaleString()}</strong>
            <span>Silver</span>
          </div>
          <div className="achKpiCard bronze">
            <strong>{totals.bronze.toLocaleString()}</strong>
            <span>Bronze</span>
          </div>
        </div>
      </section>

      <section className="achLatestCard" aria-label="Latest championship result">
        <div className="achLatestMain">
          <span className="kicker">
            <i />
            Latest Achievement
          </span>
          <h2>{nat.event.name}</h2>
          <div className="achLatestMeta">
            <span>
              {nat.event.venue_city}, {nat.event.venue_state} ·{" "}
              {nat.event.dates_display}
            </span>
            <span className="achLatestBadge">
              <Award size={14} /> {nat.headline.result} ·{" "}
              {nat.headline.skaters_won_medals_display}
            </span>
          </div>
        </div>

        <div className="achLatestRight">
          <div className="achLatestMedals">
            <div>
              <strong>{nat.headline.gold}</strong>
              <span>Gold</span>
            </div>
            <div>
              <strong>{nat.headline.silver}</strong>
              <span>Silver</span>
            </div>
            <div>
              <strong>{nat.headline.bronze}</strong>
              <span>Bronze</span>
            </div>
            <div>
              <strong>{nat.headline.total_medals}</strong>
              <span>Total</span>
            </div>
          </div>
          <Link href="/achievements/nationals-2026" className="btn">
            See the full results <ArrowRight />
          </Link>
        </div>
      </section>

      <section className="achSection" aria-labelledby="medals-by-level">
        <div className="achSectionHead">
          <div>
            <span className="kicker">
              <i />
              Competitive Ladder
            </span>
            <h2 id="medals-by-level">
              Medals by <em>level.</em>
            </h2>
          </div>
          <p className="achSectionNote">
            From district rinks to the world stage: {INTERNATIONAL_COMBINED.gold}{" "}
            gold, {INTERNATIONAL_COMBINED.silver} silver and{" "}
            {INTERNATIONAL_COMBINED.bronze} bronze internationally, and{" "}
            {NATIONAL_COMBINED.gold} gold, {NATIONAL_COMBINED.silver} silver
            and {NATIONAL_COMBINED.bronze} bronze at national events.
          </p>
        </div>

        <div className="achSplitGrid">
          <div className="achCard">
            <div className="achTableWrap">
              <table className="achTable">
                <thead>
                  <tr>
                    <th>Level</th>
                    <th className="num">Gold</th>
                    <th className="num">Silver</th>
                    <th className="num">Bronze</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {levels.map((row) => (
                    <tr key={row.level}>
                      <td>{row.level}</td>
                      <td className="num">{row.gold}</td>
                      <td className="num">{row.silver}</td>
                      <td className="num">{row.bronze}</td>
                      <td className="num">{row.medals}</td>
                    </tr>
                  ))}
                  <tr className="totalRow">
                    <td>Total</td>
                    <td className="num">{totals.gold}</td>
                    <td className="num">{totals.silver}</td>
                    <td className="num">{totals.bronze}</td>
                    <td className="num">{totals.medals}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="achFootnote">
              Career figures are based on achievements recorded on skater
              registrations up to 1 October 2026, together with the 45 medals
              from the 64th National Roller Skating Championship 2026.
            </p>
          </div>

          <div className="achCard">
            <div className="achLegend">
              <span>
                <i className="dotGold" /> Gold
              </span>
              <span>
                <i className="dotSilver" /> Silver
              </span>
              <span>
                <i className="dotBronze" /> Bronze
              </span>
            </div>
            <div className="achBars">
              {levels.map((row) => {
                const gPct = (row.gold / maxLevel) * 100;
                const sPct = (row.silver / maxLevel) * 100;
                const bPct = (row.bronze / maxLevel) * 100;
                return (
                  <div key={row.level} className="achBarRow">
                    <span>{row.level}</span>
                    <div
                      className="achBarTrack"
                      title={`${row.level}: ${row.gold}G / ${row.silver}S / ${row.bronze}B (${row.medals} total)`}
                    >
                      <div
                        className="achBarSeg gold"
                        style={{ width: `${gPct}%` }}
                      />
                      <div
                        className="achBarSeg silver"
                        style={{ width: `${sPct}%` }}
                      />
                      <div
                        className="achBarSeg bronze"
                        style={{ width: `${bPct}%` }}
                      />
                    </div>
                    <span className="achBarTotal">{row.medals}</span>
                  </div>
                );
              })}
            </div>
            <div className="achSummaryBox">
              <strong>{INTERNATIONAL_COMBINED.medals}</strong>
              {" International & Open International medals · "}
              <strong>{NATIONAL_COMBINED.medals}</strong>
              {" National & Open National medals · "}
              <strong>557</strong>
              {" State & District medals."}
            </div>
          </div>
        </div>
      </section>

      <section className="achSection" aria-labelledby="medals-by-year">
        <div className="achSectionHead">
          <div>
            <span className="kicker">
              <i />
              2016 – 2026 Progression
            </span>
            <h2 id="medals-by-year">
              Medals by <em>year.</em>
            </h2>
          </div>
          <p className="achSectionNote">
            2026 includes the 45 medals won at the 64th National Roller Skating
            Championship in December 2026 alongside portal entries up to 1
            October 2026.
          </p>
        </div>

        <div className="achSplitGrid">
          <div className="achCard">
            <div className="achTableWrap">
              <table className="achTable">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th className="num">Gold</th>
                    <th className="num">Silver</th>
                    <th className="num">Bronze</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {years.map((row) => (
                    <tr key={row.year}>
                      <td>{row.year}</td>
                      <td className="num">{row.gold}</td>
                      <td className="num">{row.silver}</td>
                      <td className="num">{row.bronze}</td>
                      <td className="num">{row.medals}</td>
                    </tr>
                  ))}
                  <tr className="totalRow">
                    <td>Total</td>
                    <td className="num">{totals.gold}</td>
                    <td className="num">{totals.silver}</td>
                    <td className="num">{totals.bronze}</td>
                    <td className="num">{totals.medals}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="achCard">
            <div className="achLegend">
              <span>
                <i className="dotGold" /> Gold
              </span>
              <span>
                <i className="dotSilver" /> Silver
              </span>
              <span>
                <i className="dotBronze" /> Bronze
              </span>
            </div>
            <div className="achBars">
              {years.map((row) => {
                const gPct = (row.gold / maxYear) * 100;
                const sPct = (row.silver / maxYear) * 100;
                const bPct = (row.bronze / maxYear) * 100;
                return (
                  <div key={row.year} className="achBarRow yearRow">
                    <span>{row.year}</span>
                    <div
                      className="achBarTrack"
                      title={`${row.year}: ${row.gold}G / ${row.silver}S / ${row.bronze}B (${row.medals} total)`}
                    >
                      <div
                        className="achBarSeg gold"
                        style={{ width: `${gPct}%` }}
                      />
                      <div
                        className="achBarSeg silver"
                        style={{ width: `${sPct}%` }}
                      />
                      <div
                        className="achBarSeg bronze"
                        style={{ width: `${bPct}%` }}
                      />
                    </div>
                    <span className="achBarTotal">{row.medals}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="achBottomNav">
        <Link href="/achievements/nationals-2026" className="btn">
          64th Nationals 2026 Results <ArrowRight />
        </Link>
        <Link href="/contact" className="textLink">
          Train with IARSA <ArrowRight />
        </Link>
        <Link href="/press" className="textLink">
          Press &amp; news <ArrowRight />
        </Link>
      </div>
    </div>
  );
}
