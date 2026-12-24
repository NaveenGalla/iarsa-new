"use client";

import { useState } from "react";
import Link from "next/link";
import { ArcadeModal } from "./ArcadeModal";
import {
  Award,
  BookOpen,
  Check,
  Gamepad2,
  Lightbulb,
  Play,
  Sparkles,
  Trophy,
} from "lucide-react";
import { getGameGuide } from "../guides";
import { medalRank } from "@/modules/arcade/domain/leaderboard";
import { useArcadeProfile } from "../storage";
import { getGameMeta, type GameId, type Medal } from "../types";

type GuideTab = "overview" | "controls" | "scoring";

export function GameGuideModal({
  open,
  gameId,
  onClose,
  showPlayLink = false,
}: {
  open: boolean;
  gameId: GameId;
  onClose: () => void;
  showPlayLink?: boolean;
}) {
  const [tab, setTab] = useState<GuideTab>("overview");
  const profile = useArcadeProfile();
  const meta = getGameMeta(gameId);
  const guide = getGameGuide(gameId);
  const record = profile.records[gameId];
  const earnedRank = medalRank(record.bestMedal);

  if (!open) return null;

  const medalTiers: { key: Exclude<Medal, "none">; label: string; pts: number; rank: number }[] = [
    { key: "bronze", label: "Bronze", pts: meta.thresholds.bronze, rank: 1 },
    { key: "silver", label: "Silver", pts: meta.thresholds.silver, rank: 2 },
    { key: "gold", label: "Gold", pts: meta.thresholds.gold, rank: 3 },
    { key: "crown", label: "Crown", pts: meta.thresholds.crown, rank: 4 },
  ];

  return (
    <ArcadeModal
      label={`How to play ${meta.title}`}
      closeLabel="Close guide"
      className="arcadeGuideModal"
      closeWithGuideKey
      onClose={onClose}
    >
      <div className="arcadeGuideHeader">
        <span
          className="arcadeGuideDiscipline"
          style={{ background: meta.accentSoft, color: "#0f172a" }}
        >
          <BookOpen size={13} /> {meta.discipline} Guide
        </span>
        <h2>How to Play {meta.title}</h2>
        <p>{guide.tagline}</p>
      </div>

      <div className="arcadeGuideTabs" role="tablist" aria-label="Guide sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "overview"}
          className={`arcadeLbTab ${tab === "overview" ? "active" : ""}`}
          onClick={() => setTab("overview")}
        >
          <Sparkles size={14} /> Quick Start
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "controls"}
          className={`arcadeLbTab ${tab === "controls" ? "active" : ""}`}
          onClick={() => setTab("controls")}
        >
          <Gamepad2 size={14} /> Controls &amp; Modes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "scoring"}
          className={`arcadeLbTab ${tab === "scoring" ? "active" : ""}`}
          onClick={() => setTab("scoring")}
        >
          <Trophy size={14} /> Scoring &amp; Medals
        </button>
      </div>

      {tab === "overview" && (
        <div className="arcadeGuideSection">
          <div className="arcadeGuideSteps">
            {guide.quickSteps.map((step, idx) => (
              <div key={step.title} className="arcadeGuideStepCard">
                <span
                  className="arcadeGuideStepNum"
                  style={{ background: meta.accent }}
                >
                  {idx + 1}
                </span>
                <div>
                  <strong>{step.title}</strong>
                  <p>{step.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="arcadeGuideTipsBox">
            <div className="arcadeGuideSubTitle">
              <Lightbulb size={15} /> Coach’s Pro Tips
            </div>
            <ul>
              {guide.proTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === "controls" && (
        <div className="arcadeGuideSection">
          <div className="arcadeGuideControls">
            {guide.controls.map((ctrl) => (
              <div key={ctrl.action} className="arcadeGuideControlRow">
                <strong>{ctrl.action}</strong>
                <div className="arcadeGuideKeys">
                  {ctrl.keys.map((k) => (
                    <kbd key={k} className="arcadeKbd">
                      {k}
                    </kbd>
                  ))}
                </div>
                <span className="arcadeGuideTouch">{ctrl.touch}</span>
              </div>
            ))}
          </div>

          <div className="arcadeGuideModes">
            {guide.modesDetail.map((m, idx) => (
              <div key={m.name} className="arcadeGuideModeCard">
                <small>Mode {idx + 1}</small>
                <strong>{m.name}</strong>
                <p>{m.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "scoring" && (
        <div className="arcadeGuideSection">
          <div className="arcadeGuideScoring">
            <div className="arcadeGuideSubTitle">
              <Award size={15} /> Scoring Rules
            </div>
            <ul>
              {guide.scoringRules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>

          <div className="arcadeGuideMedals">
            <div className="arcadeGuideSubTitle">
              <Trophy size={15} /> Medal Targets (Your Best: {record.bestScore.toLocaleString()} pts)
            </div>
            <div className="arcadeGuideMedalGrid">
              {medalTiers.map((m) => {
                const achieved = earnedRank >= m.rank;
                return (
                  <div
                    key={m.key}
                    className={`arcadeGuideMedalCard medal-${m.key} ${
                      achieved ? "achieved" : ""
                    }`}
                  >
                    <div className="arcadeGuideMedalTop">
                      <span>{m.label}</span>
                      {achieved && <Check size={14} />}
                    </div>
                    <strong>{m.pts.toLocaleString()} pts</strong>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="arcadeGuideDiffGrid">
            <div>
              <small>Rookie</small>
              <span>{guide.difficultyNotes.rookie}</span>
            </div>
            <div>
              <small>Club</small>
              <span>{guide.difficultyNotes.club}</span>
            </div>
            <div>
              <small>National</small>
              <span>{guide.difficultyNotes.national}</span>
            </div>
          </div>
        </div>
      )}

      <div className="arcadeGuideFooter">
        <span className="arcadeGuideShortcutHint">
          Shortcut: <kbd className="arcadeKbd">H</kbd> Guide ·{" "}
          <kbd className="arcadeKbd">P</kbd> Pause
        </span>
        <div className="arcadeGuideFooterActions">
          {showPlayLink ? (
            <Link
              href={`/games?play=${gameId}`}
              className="arcadeBtnPrimary"
              onClick={onClose}
            >
              <Play size={16} fill="currentColor" /> Play {meta.title}
            </Link>
          ) : (
            <button
              type="button"
              className="arcadeBtnPrimary"
              onClick={onClose}
            >
              Got it — Let’s Skate
            </button>
          )}
        </div>
      </div>
    </ArcadeModal>
  );
}
