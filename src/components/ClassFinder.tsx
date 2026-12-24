"use client";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { PROGRAMS } from "@/data/programs";
import { whatsappLink } from "@/shared/contact";

const sessions = [
  ...PROGRAMS,
  {
    title: "Slalom",
    level: "Inline",
    description:
      "Practise turns, crossovers and footwork through a line of cones. Ask the coaches about placement and available times.",
    schedule: "Schedule by enquiry",
    timings: [],
  },
];
export function ClassFinder() {
  const [choice, setChoice] = useState(0);
  const session = sessions[choice];
  return (
    <section className="finder wrap" id="programs">
      <div>
        <span className="kicker">Training at Shivaji Park</span>
        <h2>
          Find your <em>class.</em>
        </h2>
        {sessions.map((s, i) => (
          <button
            key={s.title}
            aria-pressed={choice === i}
            onClick={() => setChoice(i)}
          >
            <small>0{i + 1}</small>
            {s.title}
            <ArrowRight />
          </button>
        ))}
        <Link href="/programs" className="textLink">
          Browse by day <ArrowUpRight />
        </Link>
      </div>
      <article aria-live="polite">
        <div key={session.title}>
          <span className="kicker">{session.level}</span>
          <h3>{session.title}</h3>
          <p>{session.description}</p>
          <strong>{session.schedule}</strong>
          {session.timings.map((t) => (
            <div key={t}>{t}</div>
          ))}
          <Link
            className="btn"
            href={"/contact?program=" + encodeURIComponent(session.title)}
          >
            Ask about {session.title} <ArrowUpRight />
          </Link>
          <a
            className="finderChat"
            href={whatsappLink(
              `Hi IARSA! I'd like to know about availability for ${session.title}.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} aria-hidden="true" /> WhatsApp us
          </a>
        </div>
      </article>
    </section>
  );
}
