import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { NATIONALS_2026 } from "@/data/achievements";
import { JOURNEY_LEAD, journeyData } from "@/data/journey";
import { PINNACLE_RESULTS } from "@/data/pinnacle";
import { JourneyRoad } from "./JourneyRoad";

export function Journey() {
  const { steps, intlTotal } = journeyData();
  const disciplines = NATIONALS_2026.disciplines.map((d) => d.discipline);

  return (
    <section className="journey" id="journey">
      <div className="wrap">
        <div className="journeyHead">
          <div>
            <span className="kicker">
              <i />
              The journey
            </span>
            <h2>
              Every skater <em>starts small.</em>
            </h2>
          </div>
          <div>
            <p className="journeyLead">{JOURNEY_LEAD}</p>
            <Link className="textLink journeyMore" href="/journey">
              See the full journey <ArrowRight />
            </Link>
          </div>
        </div>
      </div>

      <JourneyRoad steps={steps} />

      <div className="wrap">

        <div className="pinnacle" id="pinnacle">
          <div className="pinnacleHead">
            <Trophy size={22} />
            <div>
              <h3>The international record</h3>
              <p>
                {intlTotal.gold} gold, {intlTotal.silver} silver and{" "}
                {intlTotal.bronze} bronze at international and open
                international events.
              </p>
            </div>
          </div>

          {PINNACLE_RESULTS.length > 0 && (
            <ul className="pinnacleList">
              {PINNACLE_RESULTS.map((r, i) => (
                <li key={i} className={r.medal.toLowerCase()}>
                  <span>
                    {r.tier} · {r.year}
                  </span>
                  <strong>
                    {r.medal} · {r.event}
                  </strong>
                  <small>
                    {r.championship}, {r.place}
                    {r.skater ? ` · ${r.skater}` : ""}
                  </small>
                </li>
              ))}
            </ul>
          )}

          <p className="pinnacleNote">
            Competed disciplines at the 64th Nationals: {disciplines.join(", ")}.
          </p>
        </div>

        <div className="journeyCta">
          <Link className="btn" href="/contact?program=Beginners">
            Start at Step 1 <ArrowRight />
          </Link>
          <Link className="textLink" href="/journey">
            Every stop, in detail <ArrowRight />
          </Link>
          <Link className="textLink" href="/achievements">
            See every medal <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  );
}
