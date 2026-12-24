"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import beginner from "../../../public/coach.webp";
import junior from "../../../public/quad-court.webp";
import senior from "../../../public/flight.webp";
import { PROGRAMS } from "@/data/programs";
const days = [
  "Full week",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export function Weekly() {
  const [day, setDay] = useState(0);
  return (
    <>
      <div className="week" role="group" aria-label="View classes by day">
        {days.map((label, i) => (
          <button
            aria-label={label}
            key={label}
            aria-pressed={day === i}
            onClick={() => setDay(i)}
          >
            {i === 0 ? label : label.slice(0, 3)}
          </button>
        ))}
      </div>
      <div className="sessions" aria-live="polite">
        {" "}
        {PROGRAMS.map((program, i) => {
          const closed = program.id === "beginners" && (day === 1 || day === 4);
          const sessions =
            day === 0 || program.id === "beginners"
              ? program.timings
              : [program.timings[day >= 6 ? 1 : 0]];
          return (
            <article key={program.id} id={program.id}>
              <Image src={[beginner, junior, senior][i]} alt="" />
              <div>
                <strong>
                  0{i + 1} / {program.level}
                </strong>
                <h2>{program.title}</h2>
                <p>{program.description}</p>
              </div>
              <div className="times">
                <b>{day === 0 ? program.schedule : days[day]}</b>
                {closed ? (
                  <p className="closed">No beginner class</p>
                ) : (
                  sessions.map((t) => {
                    const parts = t.split(": ");
                    return (
                      <p key={t}>
                        <span>{parts[0]}</span>
                        {parts[1]}
                      </p>
                    );
                  })
                )}
              </div>
              <Link
                href={"/contact?program=" + encodeURIComponent(program.title)}
                aria-label={"Enquire about " + program.title}
                className="btn"
              >
                Enquire <ArrowUpRight />
              </Link>
            </article>
          );
        })}
      </div>
    </>
  );
}
