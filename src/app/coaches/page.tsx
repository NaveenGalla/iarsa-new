import { pageMetadata } from "@/shared/seo";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { ACHIEVEMENTS_OVERVIEW, NATIONALS_2026 } from "@/data/achievements";
import {
  COACH_PRESS_SPOTLIGHT_IDS,
  PRESS_ITEMS,
  PUBLICATIONS,
  pressActionLabel,
  pressCountForCoach,
} from "@/data/press";
import { PROGRAMS } from "@/data/programs";
import { TEAM, type SourcedHighlight, type TeamMember } from "@/data/team";
import "./coaches.css";

export const metadata = pageMetadata("/coaches");

function Portrait({
  member,
  variant = "roster",
}: {
  member: TeamMember;
  variant?: "founder" | "senior" | "roster";
}) {
  if (!member.photo) return null;

  return (
    <div className={`coPortrait coPortrait--${variant}`}>
      <Image
        className="coPhoto"
        src={member.photo}
        alt={`${member.name} — ${member.role}`}
        sizes={
          variant === "roster"
            ? "(max-width: 620px) 90vw, (max-width: 900px) 45vw, (max-width: 1289px) 30vw, 370px"
            : "(max-width: 620px) 90vw, 48vw"
        }
        fetchPriority={variant === "founder" ? "high" : undefined}
        loading={variant === "founder" ? "eager" : "lazy"}
      />
    </div>
  );
}

function SourcedHighlights({
  items,
  heading,
}: {
  items?: SourcedHighlight[];
  heading?: string;
}) {
  if (!items?.length) return null;

  return (
    <div className="coHighlights">
      {heading && <h3>{heading}</h3>}
      <ul>
        {items.map(({ title, detail, source, url }) => (
          <li key={title}>
            <strong>{title}</strong>
            <p>{detail}</p>
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${source} about ${title} (opens in new tab)`}
              >
                {source}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            ) : (
              <span className="coSourceArchive">{source} · archived record</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* From the academy's own description of how it teaches. */
const PRINCIPLES = [
  {
    title: "Safety first",
    body: "Before spins or speed, every skater learns to stand, stop and fall without getting hurt.",
  },
  {
    title: "Fair play",
    body: "Skaters learn to compete hard and to respect the judges and the skaters they share the rink with.",
  },
  {
    title: "Encouragement",
    body: "From a beginner's first wobble to a routine at Nationals, the coaches are rink-side, cheering the next small step.",
  },
];

const SPOTLIGHT_ITEMS = COACH_PRESS_SPOTLIGHT_IDS.map((id) =>
  PRESS_ITEMS.find((item) => item.id === id),
).filter((item): item is NonNullable<typeof item> => Boolean(item));

export default function CoachesPage() {
  const [founder, senior, ...coaches] = TEAM;
  const totals = ACHIEVEMENTS_OVERVIEW.lifetime_totals;
  const nat = NATIONALS_2026.headline;
  const founderPressCount = pressCountForCoach(founder.name);
  const seniorPressCount = pressCountForCoach(senior.name);

  return (
    <div className="co">
      <section className="wrap coHero" aria-labelledby="coTitle">
        <nav className="coCrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">Coaches</span>
        </nav>
        <div className="coIntro">
          <h1 id="coTitle">
            Meet the <em>coaches.</em>
          </h1>
          <div>
            <p className="coLead">
              Five coaches take IARSA skaters from their first class at Shivaji Park,
              Visakhapatnam, all the way to the national podium. They teach with
              safety, fair play and encouragement at the centre of every session.
            </p>
            <div className="coHeroLinks">
              <Link className="btn" href="#coaching-team">
                Meet the team <ArrowDown aria-hidden="true" />
              </Link>
              <Link className="textLink" href="#coaching-schedule">
                Training times <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap coProfiles" id="coaching-team" aria-label="Founder and senior coach">
        <article className="coProfile">
          <Portrait member={founder} variant="founder" />
          <div className="coProfileText">
            <div className="coProfileHead">
              <h2>{founder.name}</h2>
              <ul className="coRoles">
                {founder.role.split(" · ").map((role) => (
                  <li key={role}>{role}</li>
                ))}
              </ul>
              {founder.bio && <p className="coBio">{founder.bio}</p>}
            </div>
            <SourcedHighlights items={founder.highlights} heading="Selected highlights" />
            <div className="coProfileFooter">
              <Link
                className="textLink"
                href={`/press?coach=${encodeURIComponent(founder.name)}`}
              >
                All {founderPressCount} press &amp; records <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
        <article className="coProfile">
          <Portrait member={senior} variant="senior" />
          <div className="coProfileText">
            <div className="coProfileHead">
              <h2>{senior.name}</h2>
              <ul className="coRoles">
                <li>{senior.role}</li>
              </ul>
              {senior.bio && <p className="coBio">{senior.bio}</p>}
            </div>
            <SourcedHighlights items={senior.highlights} heading="Selected highlights" />
            <div className="coProfileFooter">
              <Link className="textLink" href="/artistic">
                Explore artistic skating <ArrowRight aria-hidden="true" />
              </Link>
              <Link
                className="textLink"
                href={`/press?coach=${encodeURIComponent(senior.name)}`}
              >
                All {seniorPressCount} press &amp; records <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      </section>

      <section className="wrap coTeam" id="coaching-roster" aria-labelledby="coRosterTitle">
        <div className="coHead">
          <span className="coLabel">On the rink</span>
          <h2 id="coRosterTitle">
            Our coaching <em>team.</em>
          </h2>
        </div>
        <ul className="coGrid">
          {coaches.map((m, i) => (
            <li key={m.name} className="coCard">
              <div className="coCardTop">
                <span className="coIndex" aria-hidden="true">
                  0{i + 3}
                </span>
                <span className="coCardBadge">{m.role}</span>
              </div>
              <Portrait member={m} />
              <div className="coCardText">
                <h3>{m.name}</h3>
                {m.photoCredit && (
                  <a
                    className="coPhotoCredit"
                    href={m.photoCredit.url}
                    aria-label={`${m.photoCredit.label} for ${m.name}`}
                  >
                    {m.photoCredit.label}
                  </a>
                )}
                {m.bio && <p className="coCardBio">{m.bio}</p>}
                {m.focus && m.focus.length > 0 && (
                  <ul className="coFocus">
                    {m.focus.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                )}
                <SourcedHighlights items={m.highlights} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap coPress" id="recognition" aria-labelledby="coPressTitle">
        <div className="coHeadSplit">
          <div className="coHead">
            <span className="coLabel">Press &amp; recognition</span>
            <h2 id="coPressTitle">
              IARSA in <em>the news.</em>
            </h2>
          </div>
          <Link className="textLink coHeadAction" href="/press">
            All {PRESS_ITEMS.length} articles &amp; records <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        <div className="coPubs" aria-label="Featured in">
          <span className="coPubsLabel">Featured in</span>
          <ul>
            {PUBLICATIONS.map((pub) => (
              <li key={pub}>{pub}</li>
            ))}
          </ul>
        </div>

        <ul className="coPressGrid">
          {SPOTLIGHT_ITEMS.map((item) => (
            <li key={item.id} className="coPressCard">
              <div className="coPressMeta">
                <span className="coPressYear">{item.yearLabel}</span>
                <span className="coPressPub">{item.publication}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
              {item.url && (
                <a
                  className="coPressLink"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {pressActionLabel(item)}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="coWay">
        <div className="wrap">
          <div className="coHead">
            <span className="coLabel">How we coach</span>
            <h2>
              Three things, <em>every class.</em>
            </h2>
          </div>
          <ul className="coPrinciples">
            {PRINCIPLES.map((p) => (
              <li key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </li>
            ))}
          </ul>
          <dl className="coStats">
            <div>
              <dt>Academy founded</dt>
              <dd>2016</dd>
            </div>
            <div>
              <dt>IARSA medals</dt>
              <dd>{totals.medals}</dd>
            </div>
            <div>
              <dt>Skaters medalled at the 64th Nationals</dt>
              <dd>
                {nat.skaters_won_medals}/{nat.skaters_participated}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="wrap coWhen" id="coaching-schedule">
        <div className="coHead">
          <span className="coLabel">Find them at the rink</span>
          <h2>
            When the coaches <em>are on.</em>
          </h2>
        </div>
        <ul className="coSessions">
          {PROGRAMS.map((p) => (
            <li key={p.id}>
              <strong>{p.title}</strong>
              <span>
                {p.ageRange} · {p.schedule}
              </span>
              <ul>
                {p.timings.map((t) => (
                  <li key={t}>
                    {t.replace(/ (AM|PM)/g, "\u00a0$1").replace(/ – /g, "\u00a0–\u00a0")}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <div className="coEndLinks">
          <Link className="btn" href="/contact#visit">
            Plan a visit <ArrowRight aria-hidden="true" />
          </Link>
          <Link className="textLink" href="/journey">
            How skaters grow here <ArrowRight aria-hidden="true" />
          </Link>
          <Link className="textLink" href="/press">
            Press &amp; news archive <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
