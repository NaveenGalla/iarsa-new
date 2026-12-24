import { pageMetadata } from "@/shared/seo";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import {
  PRESS_ITEMS,
  PUBLICATIONS,
  SCOPE_LABELS,
  pressActionLabel,
} from "@/data/press";
import { PressArchive } from "./PressArchive";
import "./press.css";

export const metadata = pageMetadata("/press");

export default function PressPage() {
  const featured = PRESS_ITEMS.filter((item) => item.featured);
  const pressCount = PRESS_ITEMS.filter((item) => item.category === "press").length;
  const officialCount = PRESS_ITEMS.filter((item) => item.category === "official").length;

  return (
    <div className="pr">
      <section className="wrap prHero" aria-labelledby="prTitle">
        <nav className="prCrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">Press &amp; news</span>
        </nav>

        <div className="prIntro">
          <div>
            <span className="prLabel">Press &amp; recognition</span>
            <h1 id="prTitle">
              In the <em>news.</em>
            </h1>
          </div>
          <div className="prIntroRight">
            <p className="prLead">
              Local Visakhapatnam features, Andhra Pradesh state reports,
              national press coverage, federation records and broadcast clips
              documenting IARSA’s coaches and skaters.
            </p>
            <dl className="prMetrics">
              <div>
                <dt>Verified records</dt>
                <dd>{PRESS_ITEMS.length}</dd>
              </div>
              <div>
                <dt>News features</dt>
                <dd>{pressCount}</dd>
              </div>
              <div>
                <dt>Official records</dt>
                <dd>{officialCount}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="prPubs" aria-label="Featured publications">
          <span className="prPubsLabel">Featured in</span>
          <ul>
            {PUBLICATIONS.map((pub) => (
              <li key={pub}>{pub}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap prFeatured" aria-labelledby="prFeaturedTitle">
        <div className="prHead">
          <span className="prLabel">Featured coverage</span>
          <h2 id="prFeaturedTitle">
            Standout <em>stories.</em>
          </h2>
        </div>
        <ul className="prFeaturedGrid">
          {featured.map((item) => (
            <li key={item.id} className="prFeatCard">
              <div className="prFeatMeta">
                <div className="prFeatPills">
                  <span className="prYearPill">{item.yearLabel}</span>
                  <span className={`prScope prScope--${item.scope}`}>
                    {SCOPE_LABELS[item.scope]}
                  </span>
                </div>
                <span className="prPubName">{item.publication}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
              {item.url && (
                <a
                  className="prFeatLink"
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

      <section className="wrap prArchiveSection" id="archive" aria-labelledby="prArchiveTitle">
        <div className="prHead">
          <span className="prLabel">Complete index</span>
          <h2 id="prArchiveTitle">
            All coverage &amp; <em>records.</em>
          </h2>
        </div>
        <PressArchive items={PRESS_ITEMS} />
      </section>

      <section className="prBridge">
        <div className="wrap prBridgeIn">
          <div>
            <span className="prLabel">Keep exploring</span>
            <h2>
              Behind every <em>headline.</em>
            </h2>
            <p>
              Meet the coaches rink-side at Shivaji Park, explore our 979-medal
              record, or plan a visit to watch a session.
            </p>
          </div>
          <div className="prBridgeLinks">
            <Link className="btn" href="/coaches">
              Meet the coaches <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="textLink" href="/achievements">
              See all 979 medals <ArrowRight aria-hidden="true" />
            </Link>
            <Link className="textLink" href="/contact#visit">
              Plan a visit <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
