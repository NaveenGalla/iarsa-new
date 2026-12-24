"use client";
import { useState } from "react";

import { ArrowUpRight, Play } from "lucide-react";

import { SITE } from "@/data/site";

const films = [
  ["MUSnOwIneYI", "Camel spin", "Technique"],
  ["y9jgtf57-f8", "Artistic exhibition", "2016"],
  ["ayASLN-OPGE", "53rd Nationals · Freestyle I", "2016"],
  ["NXsfnl0-blg", "53rd Nationals · Freestyle II", "2016"],
  ["VcuMqK1Dorc", "Artistic short program", "2015"],
  ["ScmBxgapjz0", "Inline short program", "2015"],
  ["rZaR2AL3jRA", "Venu Vardhan · Short program", "2015"],
];
export function Films() {
  const [selected, select] = useState<number | null>(null);
  const [id, title] = films[selected ?? 0];
  return (
    <section id="gallery" className="archive">
      <div className="wrap">
        <div className="archiveTitle">
          <h2>
            From the <em>rink.</em>
          </h2>
          <a href={SITE.youtube}>
            IARSA on YouTube <ArrowUpRight size={18} />
          </a>
        </div>
        <div className="screening">
          <div>
            <div className="playerFrame">
              <iframe
                key={selected ?? "preview"}
                loading="lazy"
                src={
                  "https://www.youtube-nocookie.com/embed/" +
                  id +
                  (selected === null ? "?rel=0" : "?autoplay=1&rel=0")
                }
                title={title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
            <a
              href={"https://www.youtube.com/watch?v=" + id}
              className="captionLink"
            >
              {title} <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="filmList">
            {films.map(([code, name, year], i) => (
              <button
                key={code}
                aria-pressed={selected === i}
                onClick={() => select(i)}
              >
                <Play size={14} />
                {name}
                <small>{year}</small>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
