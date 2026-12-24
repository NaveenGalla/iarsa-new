"use client";

import { useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Flag, Play } from "lucide-react";
import { arcadeAudio } from "../audio";
import { submitLeaderboardScore } from "../leaderboard";
import { computeGrade, recordRun } from "../storage";
import { getGameMeta, type Achievement, type Difficulty, type RunSummary } from "../types";
import {
  ArcadeTopBar,
  DifficultyPills,
  FinishOverlay,
  GameGuideModal,
  ModePills,
} from "../ui/ArcadeShell";
import { useFullStage } from "../ui/fullStage";
import { ENDLESS, HEARTS_UNTIL, createEndless, type Endless } from "./endless";
import type { Run } from "./engine";
import { WORLDS } from "./levels";
import { Stage } from "./Stage";
import "./slalom.css";

type OnBadges = (badges: Achievement[]) => void;

const ABOUT: Record<Difficulty, string> = {
  rookie: "Gentle speed and 3 hearts.",
  club: "Faster, with 3 hearts. Points ×1.2.",
  national: "Full speed and 2 hearts. Points ×1.45.",
};

export default function SlalomEndless({ onBadgesUnlocked }: { onBadgesUnlocked: OnBadges }) {
  const router = useRouter();
  const asked = useSearchParams().get("difficulty");
  const meta = getGameMeta("1");
  const [difficulty, setDifficulty] = useState<Difficulty>(
    asked === "rookie" || asked === "national" ? asked : "club",
  );
  const [playing, setPlaying] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  useFullStage(playing);
  const { world } = ENDLESS[difficulty];

  return (
    <div className="arcadeGameShell" data-native-cursor>
      <ArcadeTopBar
        gameId="1"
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
              if (mode === 0) router.push("/games?play=1");
            }}
          />
          <DifficultyPills value={difficulty} onChange={setDifficulty} />
        </div>
      </div>
      <GameGuideModal open={helpOpen} gameId="1" onClose={() => setHelpOpen(false)} />

      <section className={`lvHero world${world}`}>
        <div>
          <span>{WORLDS[world - 1].name}</span>
          <h2>Endless Slalom</h2>
          <p>
            {ABOUT[difficulty]} Every stage gets harder. Up to stage {HEARTS_UNTIL}, a stage without a
            hit wins back a heart.
          </p>
        </div>
        <button type="button" className="arcadeBtnPrimary lvPlay" onClick={() => setPlaying(true)}>
          <Play size={20} fill="currentColor" />
          Start
        </button>
      </section>

      {playing && (
        <EndlessStage
          difficulty={difficulty}
          onQuit={() => setPlaying(false)}
          onBadgesUnlocked={onBadgesUnlocked}
        />
      )}
    </div>
  );
}

function EndlessStage({
  difficulty,
  onQuit,
  onBadgesUnlocked,
}: {
  difficulty: Difficulty;
  onQuit: () => void;
  onBadgesUnlocked: OnBadges;
}) {
  const meta = getGameMeta("1");
  const endless = useRef<Endless | null>(null);
  const endedAt = useRef(0);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const finish = (run: Run) => {
    endedAt.current = performance.now();
    const saved = recordRun("1", {
      score: run.score,
      maxStreak: run.bestGateStreak,
      extraBadges: [
        ...(run.bestGateStreak >= 12 ? ["cone_whisperer" as const] : []),
        ...(run.jumps >= 3 ? ["air_time" as const] : []),
      ],
      telemetry: {
        mode: 1,
        difficulty,
        edgeGrazes: run.grazes,
        gatesCleared: run.gates,
        airTricks: run.jumps,
      },
    });
    if (saved.newBadges.length) onBadgesUnlocked(saved.newBadges);
    const board = submitLeaderboardScore({
      gameId: "1",
      score: run.score,
      medal: saved.finalMedal,
      difficulty,
      modeLabel: meta.modes[1],
      maxStreak: run.bestGateStreak,
    });
    if (saved.finalMedal === "none") arcadeAudio.playFail();
    else arcadeAudio.playVictory(saved.finalMedal);
    setSummary({
      score: run.score,
      medal: saved.finalMedal,
      grade: computeGrade(saved.finalMedal, run.score, meta.thresholds.bronze),
      isNewBest: saved.isNewBest,
      newBadges: saved.newBadges,
      headline: `You reached stage ${run.stage + 1}`,
      stats: [
        { label: "Distance", value: `${Math.floor(run.z).toLocaleString()} m` },
        { label: "Gates", value: String(run.gates) },
        { label: "Best streak", value: String(run.bestGateStreak) },
        { label: "Edge grazes", value: String(run.grazes) },
      ],
      entryId: board.entry.id,
      rank: board.rank,
      beatName: board.beatName,
      playerName: board.entry.playerName,
      completedGoals: saved.completedGoals,
      xpEarned: saved.xpEarned,
      nextMedalTarget: saved.nextMedalTarget,
    });
  };

  return (
    <Stage
      label="Endless Slalom"
      world={ENDLESS[difficulty].world}
      create={() => {
        endless.current = createEndless(difficulty, Math.floor(Math.random() * 2 ** 32));
        return endless.current.run;
      }}
      extend={() => endless.current?.extend() ?? false}
      intro="Stage 1 · Hold ← → or drag, Space or flick up to jump"
      measure={(run) => Math.floor(run.z)}
      onEnd={finish}
      onQuit={onQuit}
      quitLabel="Quit run"
      chip={(hud) => (
        <span className="lvChip">
          <Flag size={17} aria-hidden="true" />
          <b>Stage {hud.stage}</b>
          <small>{hud.target.toLocaleString()} m</small>
        </span>
      )}
    >
      {(restart) =>
        summary && (
          <FinishOverlay
            gameId="1"
            summary={summary}
            onQuit={onQuit}
            onPlayAgain={() => {
              // A last jump press should not skip the results.
              if (performance.now() - endedAt.current > 700) restart(false);
            }}
          />
        )
      }
    </Stage>
  );
}
