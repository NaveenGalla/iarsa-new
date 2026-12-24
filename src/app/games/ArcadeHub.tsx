"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Flame,
  Gamepad2,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  DAILY_SWEEP_BONUS_XP,
  getAchievementProgress,
  getNextMedalInfo,
  useDailyGoals,
} from "./goals";
import {
  getSkaterRank,
  toggleMuted,
  useArcadeProfile,
} from "./storage";
import {
  ACHIEVEMENTS,
  GAMES_CATALOG,
  getGameMeta,
  type GameId,
} from "./types";
import { MedalPill } from "./ui/ArcadeShell";
import { GameGuideModal } from "./ui/GameGuideModal";
import { formatCode } from "@/modules/arcade/domain/player";
import { startFresh, usePlayerIdentity } from "./player";
import { SaveProgressPanel } from "./ui/SaveProgress";
import { LeaderboardPanel } from "./ui/LeaderboardPanel";

function CabinetArtwork({ id }: { id: GameId }) {
  if (id === "0") {
    return (
      <svg viewBox="0 0 280 150" className="cabinetSvg" aria-hidden="true">
        <defs>
          <linearGradient id="cab0beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points="75,0 110,0 165,150 20,150" fill="url(#cab0beam)" />
        <polygon points="180,0 215,0 265,150 120,150" fill="url(#cab0beam)" />
        <ellipse
          cx="140"
          cy="122"
          rx="95"
          ry="18"
          fill="none"
          stroke="#fda4af"
          strokeOpacity="0.35"
          strokeWidth="2"
        />
        <ellipse
          cx="140"
          cy="122"
          rx="58"
          ry="10"
          fill="none"
          stroke="#ffbd18"
          strokeOpacity="0.7"
          strokeWidth="2.5"
        />
        {/* Quad Skate Emblem */}
        <g transform="translate(115 40)">
          <path
            d="M16 12 L42 12 L46 42 L68 48 C74 50 75 62 66 64 L12 64 Z"
            fill="#fff8eb"
            stroke="#fb7185"
            strokeWidth="2.5"
          />
          <rect x="14" y="64" width="52" height="6" rx="2" fill="#94a3b8" />
          <circle cx="22" cy="76" r="7" fill="#ffbd18" />
          <circle cx="56" cy="76" r="7" fill="#ffbd18" />
        </g>
        <circle cx="58" cy="48" r="10" fill="#fb7185" />
        <circle cx="222" cy="42" r="8" fill="#38bdf8" />
        <circle cx="238" cy="76" r="6" fill="#a78bfa" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 280 150" className="cabinetSvg" aria-hidden="true">
      {/* Palm silhouettes */}
      <path d="M40 120 Q46 72 54 44" stroke="#1f6f54" strokeWidth="4" fill="none" />
      <path d="M54 44 Q32 38 22 52 M54 44 Q74 36 82 48 M54 44 Q46 24 34 28" stroke="#1f6f54" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M242 120 Q236 74 228 46" stroke="#1f6f54" strokeWidth="4" fill="none" />
      <path d="M228 46 Q250 40 260 54 M228 46 Q208 38 200 50 M228 46 Q236 26 248 30" stroke="#1f6f54" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {/* 3D Perspective rink */}
      <polygon points="112,48 168,48 256,150 24,150" fill="#102c2b" />
      <line x1="112" y1="48" x2="24" y2="150" stroke="#2dd4bf" strokeWidth="3" />
      <line x1="168" y1="48" x2="256" y2="150" stroke="#2dd4bf" strokeWidth="3" />
      <line x1="140" y1="48" x2="140" y2="150" stroke="#5eead4" strokeOpacity="0.35" strokeDasharray="6 6" strokeWidth="2" />
      <path d="M140 144 C90 122 192 98 132 72 C104 60 156 54 140 48" fill="none" stroke="#2dd4bf" strokeWidth="4" strokeLinecap="round" />
      {/* 3D Cones */}
      {[
        [94, 118, 1],
        [184, 96, 0.85],
        [116, 70, 0.68],
      ].map(([cx, cy, s], idx) => (
        <g key={idx} transform={`translate(${cx} ${cy}) scale(${s})`}>
          <polygon points="-12,0 12,0 3,-24 -3,-24" fill="#ff5a1f" />
          <polygon points="-8,-8 8,-8 5,-14 -5,-14" fill="#fff7ed" />
        </g>
      ))}
      {/* 3D badge */}
      <rect x="206" y="14" width="54" height="20" rx="10" fill="#0ea5a0" />
      <text x="233" y="28" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">
        3D
      </text>
    </svg>
  );
}

export default function ArcadeHub() {
  const profile = useArcadeProfile();
  const player = usePlayerIdentity();
  const daily = useDailyGoals();
  const rank = getSkaterRank(profile);
  const [confirmReset, setConfirmReset] = useState(false);
  const [guideGameId, setGuideGameId] = useState<GameId | null>(null);
  const [badgeFilter, setBadgeFilter] = useState<"all" | "progress" | "unlocked">("all");

  // Determine most recently played game for Quick Play CTA
  let latestGameId: GameId = "0";
  let latestTs = "";
  for (const g of GAMES_CATALOG) {
    const ts = profile.records[g.id].lastPlayedAt;
    if (ts && ts > latestTs) {
      latestTs = ts;
      latestGameId = g.id;
    }
  }
  const quickMeta = getGameMeta(latestGameId);
  const dailyDoneCount = daily.goals.filter((g) => g.completed).length;

  const filteredAchievements = ACHIEVEMENTS.filter((ach) => {
    const unlocked = profile.badges.includes(ach.id);
    if (badgeFilter === "unlocked") return unlocked;
    if (badgeFilter === "progress") return !unlocked;
    return true;
  });

  return (
    <div className="arcadeHub">
      <section className="arcadeHeroWrap">
        <div className="arcadeHeroText">
          <span className="arcadeHubKicker">
            <Gamepad2 size={15} />
            IARSA Skating Arcade · 2 Games
          </span>
          <h1>
            Skate the <em>arcade.</em>
          </h1>
          <p>
            Two games built around IARSA’s real disciplines: artistic skating
            to music with our mascot, and 3D freestyle slalom at Shivaji Park.
          </p>
          <div className="arcadeHeroActions">
            <Link
              href={`/games?play=${latestGameId}`}
              className="arcadeBtnPrimary"
            >
              <Play size={17} fill="currentColor" />
              {latestTs
                ? `Continue: ${quickMeta.title}`
                : `Quick Play: ${quickMeta.title}`}
            </Link>
            <button
              type="button"
              className="arcadeBtnSmall lightBtn"
              onClick={() => setGuideGameId(latestGameId)}
            >
              <BookOpen size={15} /> How to Play
            </button>
          </div>
        </div>

        <aside className="arcadeRankCard" aria-label="Your skater profile">
          <div className="arcadeRankTop">
            <div>
              <small>
                Skater Rank · Tier {rank.tier}
                {profile.playerName ? ` · ${profile.playerName}` : ""}
              </small>
              <h2>{rank.title}</h2>
            </div>
            <button
              type="button"
              className="arcadeIconBtn darkBtn"
              onClick={() => toggleMuted()}
              aria-label={profile.muted ? "Unmute sound" : "Mute sound"}
            >
              {profile.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>

          <div className="arcadeRankMeter">
            <div className="arcadeRankTrack">
              <div
                className="arcadeRankFill"
                style={{ width: `${Math.round(rank.progress * 100)}%` }}
              />
            </div>
            <div className="arcadeRankLabels">
              <span>{rank.points.toLocaleString()} XP</span>
              <span>
                {rank.tier < 6
                  ? `Next tier: ${rank.nextTarget.toLocaleString()} XP`
                  : "Max Rank Reached"}
              </span>
            </div>
          </div>

          <div className="arcadeRankStats">
            <div>
              <strong>{rank.medalsCount} / {GAMES_CATALOG.length}</strong>
              <small>Medals</small>
            </div>
            <div>
              <strong>
                {profile.badges.length} / {ACHIEVEMENTS.length}
              </strong>
              <small>Badges</small>
            </div>
            <div>
              <strong>{dailyDoneCount} / 3</strong>
              <small>Daily Goals</small>
            </div>
          </div>
        </aside>
      </section>

      {/* Today's Skate Goals */}
      <section className="arcadeGoalsSection" aria-label="Today's skate goals">
        <div className="arcadeGoalsHead">
          <div>
            <span className="arcadeHubKicker">
              <Target size={15} />
              Daily Challenges · Resets Midnight
            </span>
            <h2>Today’s Skate Goals ({dailyDoneCount} / 3)</h2>
          </div>
          <div
            className={`arcadeGoalSweep ${daily.sweepClaimed ? "claimed" : ""}`}
          >
            <Sparkles size={14} />
            {daily.sweepClaimed ? (
              <span>Daily Sweep Claimed (+{DAILY_SWEEP_BONUS_XP} XP)</span>
            ) : (
              <span>Complete all 3 for +{DAILY_SWEEP_BONUS_XP} Bonus XP</span>
            )}
          </div>
        </div>

        <div className="arcadeGoalsGrid">
          {daily.goals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.progress / Math.max(1, goal.target)) * 100),
            );
            const targetHref = goal.gameId
              ? `/games?play=${goal.gameId}${goal.mode !== undefined ? `&mode=${goal.mode}` : ""}`
              : `/games?play=${latestGameId}`;
            return (
              <div
                key={goal.id}
                className={`arcadeGoalCard ${goal.completed ? "done" : ""}`}
              >
                <div className="arcadeGoalTop">
                  <span
                    className="arcadeGoalXp"
                    style={{
                      background: goal.completed ? "#10b981" : "#eef0e6",
                      color: goal.completed ? "#022c22" : "#1c3a32",
                    }}
                  >
                    {goal.completed ? (
                      <>
                        <Check size={12} /> +{goal.xpReward} XP
                      </>
                    ) : (
                      `+${goal.xpReward} XP`
                    )}
                  </span>
                  <span className="arcadeGoalCounter">
                    {goal.progress.toLocaleString()} /{" "}
                    {goal.target.toLocaleString()}
                  </span>
                </div>
                <strong>{goal.title}</strong>
                <p>{goal.description}</p>
                <div className="arcadeGoalTrack">
                  <div
                    className="arcadeGoalFill"
                    style={{
                      width: `${pct}%`,
                      background: goal.completed ? "#10b981" : goal.accent,
                    }}
                  />
                </div>
                {!goal.completed && (
                  <Link href={targetHref} className="arcadeGoalPlayLink">
                    Play to complete <ArrowRight size={13} />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Game cabinets */}
      <section className="arcadeGrid" aria-label="Skating games">
        {GAMES_CATALOG.map((game) => {
          const rec = profile.records[game.id];
          const nextMedal = getNextMedalInfo(game.id, rec.bestScore);

          return (
            <article
              key={game.id}
              className="cabinetCard"
              style={
                {
                  "--cab-accent": game.accent,
                  "--cab-soft": game.accentSoft,
                  "--cab-surface": game.surface,
                } as React.CSSProperties
              }
            >
              <Link href={`/games?play=${game.id}`} className="cabinetPosterLink">
                <div className="cabinetPoster">
                  <div className="cabinetPosterTop">
                    <span className="cabinetDiscipline">{game.discipline}</span>
                    <MedalPill medal={rec.bestMedal} />
                  </div>
                  <CabinetArtwork id={game.id} />
                </div>
              </Link>

              <div className="cabinetBody">
                <div className="cabinetTitleRow">
                  <Link href={`/games?play=${game.id}`}>
                    <h3>{game.title}</h3>
                  </Link>
                  <Link
                    href={`/games?play=${game.id}`}
                    className="cabinetPlayBtn"
                    aria-label={`Play ${game.title}`}
                  >
                    <Play size={18} fill="currentColor" />
                  </Link>
                </div>
                <p>{game.description}</p>

                <div className="cabinetModes">
                  {game.modes.map((m, idx) => (
                    <Link
                      key={m}
                      href={`/games?play=${game.id}&mode=${idx}`}
                      className="cabinetModeLink"
                      title={`Launch ${game.title} in ${m} mode`}
                    >
                      {m}
                    </Link>
                  ))}
                </div>

                <div className="cabinetProgressWrap">
                  <div className="cabinetProgressLabel">
                    <span>
                      {nextMedal.nextMedal
                        ? `Next: ${nextMedal.nextMedal.toUpperCase()} (${nextMedal.nextThreshold.toLocaleString()})`
                        : "Crown Rank Achieved!"}
                    </span>
                    <span>
                      {rec.bestScore > 0
                        ? `${rec.bestScore.toLocaleString()} pts`
                        : "Not played"}
                    </span>
                  </div>
                  <div className="cabinetProgressTrack">
                    <div
                      className="cabinetProgressFill"
                      style={{
                        width: `${nextMedal.progressPct}%`,
                        background: game.accent,
                      }}
                    />
                  </div>
                </div>

                <div className="cabinetFooter">
                  <span className="cabinetBest">
                    <Trophy size={14} />
                    Best:{" "}
                    <strong>
                      {rec.bestScore > 0 ? rec.bestScore.toLocaleString() : "—"}
                    </strong>
                  </span>
                  <div className="cabinetActions">
                    <button
                      type="button"
                      className="cabinetGuideBtn"
                      onClick={() => setGuideGameId(game.id)}
                    >
                      <BookOpen size={13} /> Guide
                    </button>
                    <span className="cabinetControls">{game.controls}</span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <LeaderboardPanel initialTab="overall" />

      <SaveProgressPanel />

      <section className="arcadeTrophySection" aria-label="Trophy cabinet">
        <div className="arcadeTrophyHead">
          <div>
            <span className="arcadeHubKicker">
              <Award size={15} />
              Trophy Cabinet
            </span>
            <h2>
              {profile.badges.length} of {ACHIEVEMENTS.length} badges unlocked
            </h2>
          </div>

          <div className="arcadeTrophyTools">
            <div className="arcadePillGroup" role="group" aria-label="Filter badges">
              <button
                type="button"
                className={`arcadePill ${badgeFilter === "all" ? "active" : ""}`}
                onClick={() => setBadgeFilter("all")}
              >
                All ({ACHIEVEMENTS.length})
              </button>
              <button
                type="button"
                className={`arcadePill ${badgeFilter === "progress" ? "active" : ""}`}
                onClick={() => setBadgeFilter("progress")}
              >
                In Progress ({ACHIEVEMENTS.length - profile.badges.length})
              </button>
              <button
                type="button"
                className={`arcadePill ${badgeFilter === "unlocked" ? "active" : ""}`}
                onClick={() => setBadgeFilter("unlocked")}
              >
                Unlocked ({profile.badges.length})
              </button>
            </div>

            {profile.totalRuns > 0 && (
              <div className="arcadeResetWrap">
                {!confirmReset ? (
                  <button
                    type="button"
                    className="arcadeBtnSmall lightBtn"
                    onClick={() => setConfirmReset(true)}
                  >
                    <RotateCcw size={14} /> Reset Progress
                  </button>
                ) : (
                  <div className="arcadeConfirmReset">
                    <span>
                      {player
                        ? `Start again as a new player? What you have saved stays under ${formatCode(player.code)}`
                        : "Clear all local scores & badges?"}
                    </span>
                    <button
                      type="button"
                      className="arcadeBtnDanger"
                      onClick={() => {
                        startFresh();
                        setConfirmReset(false);
                      }}
                    >
                      <Check size={14} /> Confirm
                    </button>
                    <button
                      type="button"
                      className="arcadeBtnSmall lightBtn"
                      onClick={() => setConfirmReset(false)}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="arcadeBadgeGrid">
          {filteredAchievements.map((ach) => {
            const unlocked = profile.badges.includes(ach.id);
            const prog = getAchievementProgress(ach, profile);
            return (
              <div
                key={ach.id}
                className={`arcadeBadgeCard ${unlocked ? "unlocked" : "locked"}`}
              >
                <div
                  className="arcadeBadgeDot"
                  style={{
                    background: unlocked ? ach.accent : "transparent",
                    borderColor: ach.accent,
                  }}
                >
                  {unlocked ? <Check size={16} /> : <Flame size={15} />}
                </div>
                <div className="arcadeBadgeBody">
                  <div className="arcadeBadgeTitleRow">
                    <strong>{ach.title}</strong>
                    <span className="arcadeBadgeProgressText">{prog.label}</span>
                  </div>
                  <p>{ach.description}</p>
                  {!unlocked && (
                    <div className="arcadeBadgeProgressTrack">
                      <div
                        className="arcadeBadgeProgressFill"
                        style={{
                          width: `${prog.pct}%`,
                          background: ach.accent,
                        }}
                      />
                    </div>
                  )}
                  {!unlocked && ach.gameId && (
                    <Link
                      href={`/games?play=${ach.gameId}`}
                      className="arcadeBadgePlayLink"
                    >
                      Play {getGameMeta(ach.gameId).title} <ArrowRight size={12} />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="arcadeRinkBanner">
        <div>
          <span className="arcadeHubKicker">Shivaji Park · Visakhapatnam</span>
          <h3>Ready to lace up on the real rink?</h3>
          <p>
            Try Artistic Quad, Freestyle Slalom, or Speed classes with IARSA
            coaches in MVP Colony.
          </p>
        </div>
        <Link href="/contact" className="btn">
          Book a Trial Session <ArrowRight size={18} />
        </Link>
      </section>

      {guideGameId !== null && (
        <GameGuideModal
          open
          gameId={guideGameId}
          showPlayLink
          onClose={() => setGuideGameId(null)}
        />
      )}
    </div>
  );
}
