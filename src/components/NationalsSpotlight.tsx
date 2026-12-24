import Link from "next/link";
import { ArrowRight, Award, Star } from "lucide-react";
import { ACHIEVEMENTS_OVERVIEW, NATIONALS_2026 } from "@/data/achievements";

export function NationalsSpotlight() {
  const { event, headline, badges, credits } = NATIONALS_2026;
  const totalLifetime = ACHIEVEMENTS_OVERVIEW.lifetime_totals.medals;

  return (
    <section
      className="wrap nationalsSpotWrap"
      aria-label="64th National Roller Skating Championship 2026"
    >
      <div className="nationalsSpot">
        <div className="nationalsSpotMain">
          <span className="kicker nationalsKicker">
            <i />
            Latest Achievement · {event.dates_display} · {event.venue_city},{" "}
            {event.venue_state}
          </span>

          <h2>
            64th National Roller Skating <em>Championship 2026</em>
          </h2>

          <p className="nationalsSummary">
            All {headline.skaters_participated} IARSA skaters who competed in{" "}
            {event.venue_city} returned with medals — winning{" "}
            {headline.total_medals} medals across eight artistic and inline
            disciplines, including Show Group Gold and Precision Silver.
          </p>

          <div className="nationalsCreditsInline">
            {credits.map((c) => (
              <div key={c.name}>
                <strong>{c.name}</strong>
                <span>{c.roles.join(" · ")}</span>
              </div>
            ))}
          </div>

          <div className="nationalsSpotActions">
            <Link href="/achievements/nationals-2026" className="btn">
              See Full 64th Nationals Results <ArrowRight />
            </Link>
            <Link href="/achievements" className="nationalsSecondaryLink">
              {totalLifetime.toLocaleString()} Lifetime Medals{" "}
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        <div className="nationalsBoard" aria-label="Championship medal summary">
          <div className="natBoardTop">
            <div className="natBoardStat isGold">
              <strong>{headline.result.replace(" Result", "")}</strong>
              <div>
                <span>Result</span>
                <small>{headline.skaters_won_medals_display}</small>
              </div>
            </div>

            <div className="natBoardDivider" aria-hidden="true" />

            <div className="natBoardStat">
              <strong>{headline.total_medals}</strong>
              <div>
                <span>Total Medals</span>
                <small>Across 8 disciplines</small>
              </div>
            </div>
          </div>

          <div className="natBoardMedals">
            <div className="natMedalTile gold">
              <strong>{headline.gold}</strong>
              <span>Gold</span>
            </div>
            <div className="natMedalTile silver">
              <strong>{headline.silver}</strong>
              <span>Silver</span>
            </div>
            <div className="natMedalTile bronze">
              <strong>{headline.bronze}</strong>
              <span>Bronze</span>
            </div>
          </div>

          <div className="natBoardRecords">
            <div className="natRecordsLabel">
              <Award size={13} />
              <span>Andhra Pradesh Artistic Records</span>
            </div>
            <div className="natRecordGrid">
              {badges.map((b) => (
                <div key={b.text} className="natRecordItem">
                  <Star size={12} fill="currentColor" />
                  <span>{b.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="natBoardFoot">
            RSFI (India Skate, estd. 1955) · Hosted by KRSA
          </div>
        </div>
      </div>
    </section>
  );
}
