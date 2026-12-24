import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import {
  ACHIEVEMENTS_OVERVIEW,
  INTERNATIONAL_COMBINED,
  NATIONALS_2026,
} from "@/data/achievements";

export function AchievementsStrip() {
  const totals = ACHIEVEMENTS_OVERVIEW.lifetime_totals;
  const nat = NATIONALS_2026.headline;

  return (
    <section className="proofStrip" aria-label="IARSA medal record">
      <div className="wrap proofStripInner">
        <div className="proofStripStats">
          <div className="proofStatPrimary">
            <strong>{totals.medals.toLocaleString()}</strong>
            <div>
              <span>Lifetime Medals</span>
              <small>
                {totals.gold} Gold · {totals.silver} Silver · {totals.bronze}{" "}
                Bronze
              </small>
            </div>
          </div>

          <div className="proofStatDivider" aria-hidden="true" />

          <div className="proofStat">
            <strong>{nat.total_medals}</strong>
            <span>64th Nationals 2026</span>
          </div>

          <div className="proofStat">
            <strong>{nat.result.replace(" Result", "")}</strong>
            <span>
              {nat.skaters_won_medals}/{nat.skaters_participated} Skaters Won
            </span>
          </div>

          <div className="proofStat">
            <strong>{INTERNATIONAL_COMBINED.medals}</strong>
            <span>International Medals</span>
          </div>
        </div>

        <Link href="/achievements" className="proofStripCta">
          <Trophy size={16} />
          <span>Explore achievements</span>
          <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  );
}
