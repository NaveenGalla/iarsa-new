"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, Play } from "lucide-react";
import { getGameMeta, type Achievement, type Difficulty } from "../types";
import { ArcadeTopBar, GameGuideModal, ModePills } from "../ui/ArcadeShell";
import { useFullStage } from "../ui/fullStage";
import { CHOREO, ROUNDS, createChoreo } from "./choreo";
import { RemixShow } from "./RemixShow";
import { VENUES, type Song } from "./songs";
import "../slalom/slalom.css";
import "./remix.css";

const LEVELS = Object.keys(CHOREO) as Difficulty[];

export default function ChoreoMemory({
  onBadgesUnlocked,
}: {
  onBadgesUnlocked: (badges: Achievement[]) => void;
}) {
  const router = useRouter();
  const asked = useSearchParams().get("difficulty") as Difficulty;
  const main = LEVELS.includes(asked) ? asked : "rookie";
  const meta = getGameMeta("0");
  const [run, setRun] = useState<{ id: number; level: Difficulty; song: Song } | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  useFullStage(run !== null);

  /** Every run is a new routine, so it cannot be learned by heart. */
  const start = (level: Difficulty) =>
    setRun((prev) => ({ id: (prev?.id ?? 0) + 1, level, song: createChoreo(level) }));

  return (
    <div className="arcadeGameShell" data-native-cursor>
      <ArcadeTopBar
        gameId="0"
        helpOpen={helpOpen}
        onToggleHelp={() => setHelpOpen((open) => !open)}
        onOpenRanks={() => {}}
      />
      <div className="arcadeSubHeader">
        <div>
          <span className="arcadeGameKicker" style={{ color: meta.accent }}>
            {meta.discipline}
          </span>
          <h1>{meta.title}</h1>
        </div>
        <div className="arcadeConfigRow">
          <ModePills
            modes={meta.modes}
            value={1}
            onChange={(mode) => {
              if (mode === 0) router.push("/games?play=0");
            }}
          />
        </div>
      </div>
      <GameGuideModal open={helpOpen} gameId="0" onClose={() => setHelpOpen(false)} />

      <section className="lvHero rxHero">
        <div>
          <span>Choreo Memory</span>
          <h2>Watch it. Skate it back.</h2>
          <p>{ROUNDS} rounds, one move longer each time. The routine is new every run.</p>
        </div>
        <button type="button" className="arcadeBtnPrimary lvPlay" onClick={() => start(main)}>
          <Play size={20} fill="currentColor" />
          Start {CHOREO[main].name}
        </button>
      </section>

      <div className="lvWorlds">
        <section className="lvWorld rxVenue1">
          <header>
            <div>
              <h3>Pick your level</h3>
              <p>A round with a slip costs a heart. Lose them all and the show is over.</p>
            </div>
          </header>
          <ol className="rxSongs">
            {LEVELS.map((level, i) => {
              const { name, hearts, bpm, venue } = CHOREO[level];
              return (
                <li key={level}>
                  <button type="button" className={`lvCard${level === main ? " next" : ""}`} onClick={() => start(level)}>
                    <span className="lvNumber">{i + 1}</span>
                    <span className="lvName">{name}</span>
                    <span className="lvAbout">{VENUES[venue - 1].name}</span>
                    <span className="lvStars" role="img" aria-label={`${hearts} ${hearts === 1 ? "heart" : "hearts"}`}>
                      {Array.from({ length: hearts }, (_, n) => (
                        <Heart key={n} size={18} className="rxHeart" aria-hidden="true" />
                      ))}
                    </span>
                    <small>{bpm} BPM</small>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      {run && (
        <RemixShow
          key={run.id}
          kind="choreo"
          level={run.level}
          song={run.song}
          onAgain={() => start(run.level)}
          onQuit={() => setRun(null)}
          onBadgesUnlocked={onBadgesUnlocked}
        />
      )}
    </div>
  );
}
