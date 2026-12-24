import { pageMetadata } from "@/shared/seo";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { JourneyRoad } from "@/components/JourneyRoad";
import { NATIONALS_2026 } from "@/data/achievements";
import { JOURNEY_LEAD, journeyData, lvl } from "@/data/journey";
import { PINNACLE_RESULTS } from "@/data/pinnacle";
import { PROGRAMS } from "@/data/programs";

export const metadata = pageMetadata("/journey");

type Medals = { gold: number; silver: number; bronze: number; medals: number };

const program = (id: string) => PROGRAMS.find((p) => p.id === id)!;
const add = (a: Medals, b: Medals): Medals => ({
  gold: a.gold + b.gold,
  silver: a.silver + b.silver,
  bronze: a.bronze + b.bronze,
  medals: a.medals + b.medals,
});

interface Chapter {
  id: string;
  learn: string[];
  classId: string;
  medals?: { label: string; row: Medals }[];
  note?: string;
  next: string;
}

/* What each stop on the road looks like up close. */
const CHAPTERS: Chapter[] = [
  {
    id: "hobby",
    learn: [
      "Standing up and rolling on quad skates",
      "Turning and stopping",
      "Falling without getting hurt",
      "Getting comfortable on wheels, at any age",
    ],
    classId: "beginners",
    next: "When the basics feel easy, skaters move on to Juniors Artistic and start building routines.",
  },
  {
    id: "performance",
    learn: [
      "Steps, spins and spirals",
      "Linking them into a routine set to music",
      "Skating with people watching",
      "Holding a line and a rhythm from start to finish",
    ],
    classId: "juniors-artistic",
    note: `Routines IARSA skaters competed in at the last Nationals: ${NATIONALS_2026.disciplines
      .map((d) => d.discipline)
      .join(", ")}.`,
    next: "A routine that holds up in practice is ready for its first competition at district level.",
  },
  {
    id: "district-state",
    learn: [
      "Skating one attempt in front of a panel of judges",
      "Being marked on technique and artistry",
      "Handling nerves, a crowd and a scoreboard",
    ],
    classId: "juniors-artistic",
    medals: [
      { label: "District", row: lvl("District") },
      { label: "State", row: lvl("State") },
    ],
    next: "Do well at state level and the road leads on to the national championships.",
  },
  {
    id: "nationals",
    learn: [
      "A full season of training towards one championship",
      "Competing against the best skaters in the country",
      "Training on the days they would rather sleep in",
    ],
    classId: "senior-artistic",
    medals: [
      { label: "National", row: lvl("National") },
      { label: "Open National", row: lvl("Open National") },
    ],
    next: "From age 13, the strongest national skaters can be picked to represent India.",
  },
  {
    id: "team-india",
    learn: [
      "International selection and a place on the Indian team",
      "Competing at Asian and world events",
      "Skating in India's colours",
    ],
    classId: "senior-artistic",
    medals: [
      { label: "International", row: lvl("International") },
      { label: "Open International", row: lvl("Open International") },
    ],
    next: "Few skaters get here, and every one of them started as a hobby at Shivaji Park.",
  },
];

function MedalBar({ label, row }: { label: string; row: Medals }) {
  return (
    <div className="jpMedal">
      <div className="jpMedalHead">
        <span>{label}</span>
        <strong>{row.medals}</strong>
      </div>
      <div className="jpMedalBar" aria-hidden="true">
        <i className="g" style={{ flex: row.gold }} />
        <i className="s" style={{ flex: row.silver }} />
        <i className="b" style={{ flex: row.bronze }} />
      </div>
      <p>
        {row.gold} gold · {row.silver} silver · {row.bronze} bronze
      </p>
    </div>
  );
}

export default function JourneyPage() {
  const { steps, nat } = journeyData();

  return (
    <div className="jp">
      <section className="wrap jpHero">
        <nav className="jpCrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <ChevronRight size={14} />
          <span aria-current="page">The journey</span>
        </nav>
        <span className="kicker">
          <i />
          The journey
        </span>
        <h1>
          Every skater <em>starts small.</em>
        </h1>
        <p className="jpLead">{JOURNEY_LEAD}</p>
        <ol className="jpStops">
          {steps.map((s, i) => (
            <li key={s.title}>
              <a href={`#${CHAPTERS[i].id}`}>
                <b>0{i + 1}</b>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
        <p className="jpHint">Scroll to ride along with one skater, from her first class to the podium.</p>
      </section>

      <JourneyRoad steps={steps} />

      <div className="jpChapters">
        {CHAPTERS.map((c, i) => {
          const s = steps[i];
          const p = program(c.classId);
          const total = c.medals?.reduce((a, m) => add(a, m.row), {
            gold: 0,
            silver: 0,
            bronze: 0,
            medals: 0,
          });
          return (
            <section key={c.id} id={c.id} className={`jpChapter jpC${i + 1}`}>
              <div className="wrap jpChapterIn">
                <div className="jpChapterHead">
                  <span className="jpNum">0{i + 1}</span>
                  <small>{s.title}</small>
                  <h2>{s.headline}</h2>
                  <p>{s.body}</p>
                  <div className="jpGrow">
                    <span>What it builds</span>
                    <em>{s.grow}</em>
                    <span>{s.growNote}</span>
                  </div>
                </div>

                <div className="jpChapterBody">
                  <div className="jpCard">
                    <h3>What they learn</h3>
                    <ul className="jpLearn">
                      {c.learn.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                    {c.note && <p className="jpNote">{c.note}</p>}
                  </div>

                  {c.id === "nationals" && (
                    <div className="jpCard jpHighlight">
                      <h3>64th Nationals, December 2026</h3>
                      <strong>
                        {nat.skaters_won_medals}/{nat.skaters_participated}
                      </strong>
                      <p>
                        IARSA skaters who competed came home with a medal: {nat.total_medals} in all,{" "}
                        {nat.gold} gold, {nat.silver} silver and {nat.bronze} bronze.
                      </p>
                      <Link className="textLink" href="/achievements/nationals-2026">
                        See the results <ArrowRight />
                      </Link>
                    </div>
                  )}

                  {c.medals && total && (
                    <div className="jpCard">
                      <h3>IARSA medals at this level</h3>
                      <div className="jpMedals">
                        {c.medals.map((m) => (
                          <MedalBar key={m.label} {...m} />
                        ))}
                      </div>
                      {c.id === "team-india" && PINNACLE_RESULTS.length > 0 && (
                        <ul className="jpPinnacle">
                          {PINNACLE_RESULTS.map((r, k) => (
                            <li key={k}>
                              <strong>
                                {r.medal} · {r.event}
                              </strong>
                              <span>
                                {r.championship}, {r.place}, {r.year}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  <div className="jpCard jpClass">
                    <h3>The class</h3>
                    <strong>{p.title}</strong>
                    <p>
                      {p.ageRange} · {p.schedule}
                    </p>
                    <ul>
                      {p.timings.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <Link className="textLink" href={`/contact?program=${encodeURIComponent(p.title)}`}>
                      Ask about {p.title} <ArrowRight />
                    </Link>
                  </div>

                  <p className="jpNext">
                    <span>{i < CHAPTERS.length - 1 ? "Next stop" : "The summit"}</span>
                    {c.next}
                  </p>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <section className="wrap jpEnd">
        <h2>
          Every one of them <em>started at stop one.</em>
        </h2>
        <p>Beginners of any age can join a morning or evening batch at Shivaji Park.</p>
        <div className="jpEndLinks">
          <Link className="btn" href="/contact?program=Beginners">
            Start at stop one <ArrowRight />
          </Link>
          <Link className="textLink" href="/achievements">
            See every medal <ArrowRight />
          </Link>
        </div>
      </section>
    </div>
  );
}
