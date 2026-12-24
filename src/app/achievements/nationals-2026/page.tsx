import { pageMetadata } from "@/shared/seo";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Award, ChevronRight, Star } from "lucide-react";
import { NATIONALS_2026, NATIONALS_POSTERS } from "@/data/achievements";
import { NationalsResultsClient } from "./NationalsResultsClient";
import "../achievements.css";

export const metadata = pageMetadata("/achievements/nationals-2026");

export default function Nationals2026Page() {
  const { event, headline, badges, credits, disciplines } = NATIONALS_2026;

  return (
    <div className="wrap achPage">
      <nav className="achBreadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <ChevronRight size={14} />
        <Link href="/achievements">Achievements</Link>
        <ChevronRight size={14} />
        <span aria-current="page">64th Nationals 2026</span>
      </nav>

      <section className="achHero">
        <span className="achHeroEyebrow">
          <Award size={14} />
          Latest Achievement · {event.dates_display} · {event.venue_city},{" "}
          {event.venue_state}
        </span>
        <h1>{event.name}</h1>

        <div className="nationalsResultPill">
          <Award size={15} />
          <strong>{headline.result}</strong>
          <span>· {headline.skaters_won_medals_display}</span>
        </div>

        <div className="achKpiGrid cols5">
          <div className="achKpiCard gold">
            <strong>{headline.gold}</strong>
            <span>Gold</span>
          </div>
          <div className="achKpiCard silver">
            <strong>{headline.silver}</strong>
            <span>Silver</span>
          </div>
          <div className="achKpiCard bronze">
            <strong>{headline.bronze}</strong>
            <span>Bronze</span>
          </div>
          <div className="achKpiCard highlight">
            <strong>{headline.total_medals}</strong>
            <span>Total Medals</span>
          </div>
          <div className="achKpiCard">
            <strong>{headline.skaters_participated}</strong>
            <span>Participants</span>
          </div>
        </div>

        <div className="natBadgeGrid">
          {badges.map((b) => (
            <div key={b.text} className="natBadgeCard">
              <Star size={14} fill="currentColor" />
              <span>{b.text}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="natAboutGrid" aria-label="Event summary and credits">
        <div className="achCard">
          <h2>About this result</h2>
          <p>
            IARSA skaters from Visakhapatnam took part in the 64th National
            Roller Skating Championship 2026, held in {event.venue_city},{" "}
            {event.venue_state}, from {event.dates_display}. All{" "}
            {headline.skaters_participated} of our skaters who competed won
            medals.
          </p>
          <p>
            Together they won {headline.total_medals} medals ({headline.gold}{" "}
            gold, {headline.silver} silver and {headline.bronze} bronze) across
            eight disciplines: Figure Skating, Free Skating, Inline Skating,
            Solo Dance, Couple Dance, Pair Skating, Precision and Show Group.
            Our 10–12 Years Show Group won gold, and our Precision team won
            silver.
          </p>
          <div className="natFedNote">
            Federation: {event.federation}. Host association: {event.host}.{" "}
            {headline.counting_rule} (Counted per skater:{" "}
            {headline.per_skater_medal_entries.total} medal entries —{" "}
            {headline.per_skater_medal_entries.gold} gold,{" "}
            {headline.per_skater_medal_entries.silver} silver,{" "}
            {headline.per_skater_medal_entries.bronze} bronze.)
          </div>
        </div>

        <div className="natCreditsStack">
          {credits.map((c) => (
            <div key={c.name} className="natCreditCard">
              <strong>{c.name}</strong>
              {c.roles.map((r) => (
                <span key={r}>{r}</span>
              ))}
            </div>
          ))}
        </div>
      </section>

      <NationalsResultsClient
        disciplines={disciplines}
        posters={NATIONALS_POSTERS}
      />

      <div className="achBottomNav">
        <Link href="/achievements" className="textLink">
          <ArrowLeft size={16} /> All achievements (979 medals)
        </Link>
        <Link href="/contact" className="btn">
          Join IARSA <ArrowRight />
        </Link>
      </div>
    </div>
  );
}
