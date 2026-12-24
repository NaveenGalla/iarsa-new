"use client";
import { useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  type MotionValue,
} from "framer-motion";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, MapPin } from "lucide-react";
import { basePath as mediaRoot } from "@/shared/site-url";
import { ReelPlayback } from "./ReelPlayback";
import { ScrollFilm } from "./ScrollFilm";
import { SkateStamp } from "./SkateStamp";

const disciplines = {
  artistic: {
    name: "Artistic",
    gear: "Quad skates",
    summary:
      "Build a routine with flowing edges, spins and footwork set to music.",
    technique: "Spin",
  },
  slalom: {
    name: "Slalom",
    gear: "Inline skates",
    summary:
      "Learn to carve tight turns and cross your feet through a line of cones.",
    technique: "Snake",
  },
};
type Style = keyof typeof disciplines;

function Panel({
  style,
  progress,
  solo,
  reduced,
}: {
  style: Style;
  progress: MotionValue<number>;
  solo: boolean;
  reduced: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const meta = disciplines[style];
  const file = mediaRoot + "/reel-" + style;
  const destination = solo ? "#technique" : "/" + style;
  return (
    <Link
      className={"filmPanel " + style}
      href={destination}
      aria-label={solo ? "Explore the moves" : "Explore " + meta.name}
    >
      {failed || reduced ? (
        <div
          className="fallback"
          style={{ backgroundImage: "url(" + file + ".jpg)" }}
        />
      ) : (
        <ScrollFilm
          progress={progress}
          src={file + ".mp4"}
          poster={file + ".jpg"}
          onError={() => setFailed(true)}
        />
      )}
      <div className="filmTag">
        <span>
          <small>{solo ? "Technique guide" : meta.gear}</small>
          {solo ? "The moves" : meta.name}
        </span>
        <ArrowUpRight />
      </div>
    </Link>
  );
}
function PathGuide({
  style,
  progress,
}: {
  style: Style;
  progress: MotionValue<number>;
}) {
  const path =
    style === "slalom"
      ? "M0 42Q30 -18 60 42T120 42T180 42T240 42T300 42T360 42"
      : "M0 65C120 66 150 -4 205 13S232 87 174 72S133 4 186 21S212 74 178 60S154 21 184 32S195 53 181 46Q222 22 360 18";
  return (
    <div className="pathGuide">
      <span>{disciplines[style].technique} pattern</span>
      <svg viewBox="0 0 360 84" aria-hidden="true">
        {style === "slalom" &&
          [30, 90, 150, 210, 270, 330].map((x) => (
            <circle key={x} cx={x} cy="42" r="5" fill="currentColor" />
          ))}
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          opacity=".24"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
        <motion.path
          d={path}
          fill="none"
          stroke="var(--red)"
          strokeWidth="4"
          strokeLinecap="round"
          style={{ pathLength: progress }}
        />
      </svg>
    </div>
  );
}

export function Cover({ chapter }: { chapter?: 1 | 2 }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 165,
    damping: 27,
    restDelta: 0.0001,
  });
  const style = chapter === 1 ? "slalom" : "artistic";
  const meta = disciplines[style];
  return (
    <section
      ref={ref}
      className="opening"
      data-style={chapter ? style : "both"}
      aria-label={chapter ? meta.name + " skating" : "Roller skating in Vizag"}
    >
      <div className="billboard">
        <div className="duet wrap">
          <div className="intro">
            <span className="eyebrow">
              <i />
              {chapter ? meta.gear : "Indian Amateur Roller Skating Academy"}
            </span>
            <h1>
              {chapter
                ? chapter === 1
                  ? "Freestyle"
                  : "Artistic"
                : "Vizag on"}
              <br />
              <em>
                {chapter ? (chapter === 1 ? "Slalom." : "Skating.") : "Wheels."}
              </em>
            </h1>
            <p>
              {chapter
                ? meta.summary
                : "Artistic roller skating and freestyle slalom for all ages at Shivaji Park, Visakhapatnam."}
            </p>
            <div className="filmActions">
              <Link
                className="btn"
                href={
                  !chapter
                    ? "#programs"
                    : chapter === 1
                      ? "/contact?program=Slalom"
                      : "/programs"
                }
              >
                {!chapter
                  ? "Find a class"
                  : chapter === 1
                    ? "Ask about slalom"
                    : "View classes"}
                <ArrowUpRight />
              </Link>
              {!reduced && <ReelPlayback reel={ref} solo={!!chapter} />}
            </div>
            {chapter && <PathGuide progress={progress} style={style} />}
          </div>
          <div className="doubleFeature">
            {(!chapter || chapter === 2) && (
              <Panel
                style="artistic"
                progress={progress}
                solo={!!chapter}
                reduced={!!reduced}
              />
            )}
            {(!chapter || chapter === 1) && (
              <Panel
                style="slalom"
                progress={progress}
                solo={!!chapter}
                reduced={!!reduced}
              />
            )}
            <SkateStamp />
          </div>
        </div>
        <div className="cueLine wrap">
          <Link href="/contact#visit">
            <MapPin size={16} /> Shivaji Park, Vizag
          </Link>
          <span>
            <motion.i style={{ scaleX: progress }} />
          </span>
          <a href={chapter ? "#technique" : "#programs"}>
            {chapter
              ? "Technique guide"
              : reduced
                ? "Class finder"
                : "Scroll to skate"}
            <ArrowDown size={17} />
          </a>
        </div>
      </div>
    </section>
  );
}
