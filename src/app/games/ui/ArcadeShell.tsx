"use client";

import { useEffect, useState, useSyncExternalStore, type ComponentPropsWithoutRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Crown,
  HelpCircle,
  ListOrdered,
  Medal as MedalIcon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { getNextMedalInfo } from "../goals";
import { updateLeaderboardEntryName } from "../leaderboard";
import { toggleMuted, useArcadeProfile } from "../storage";
import {
  DIFFICULTIES,
  GAMES_CATALOG,
  getGameMeta,
  type Achievement,
  type Difficulty,
  type GameId,
  type Medal,
  type RunSummary,
} from "../types";
import { GameGuideModal } from "./GameGuideModal";
import { LeaderboardModal } from "./LeaderboardPanel";
import { SaveProgressButton } from "./SaveProgress";

export { GameGuideModal };

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeMotion(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function getMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(REDUCED_QUERY).matches;
}
function getMotionServer() {
  return false;
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeMotion,
    getMotionSnapshot,
    getMotionServer,
  );
}

export function MedalPill({
  medal,
  compact = false,
}: {
  medal: Medal;
  compact?: boolean;
}) {
  if (medal === "none") {
    return compact ? null : (
      <span className="arcadeMedalPill medal-none">No medal yet</span>
    );
  }
  const labels: Record<Exclude<Medal, "none">, string> = {
    bronze: "Bronze",
    silver: "Silver",
    gold: "Gold",
    crown: "Crown",
  };
  return (
    <span className={`arcadeMedalPill medal-${medal}`}>
      {medal === "crown" ? <Crown size={14} /> : <MedalIcon size={14} />}
      {!compact && labels[medal]}
    </span>
  );
}

export function ArcadeTopBar({
  gameId,
  helpOpen,
  onToggleHelp,
  onOpenRanks,
}: {
  gameId: GameId;
  helpOpen: boolean;
  onToggleHelp: () => void;
  onOpenRanks: () => void;
}) {
  const router = useRouter();
  const profile = useArcadeProfile();
  const record = profile.records[gameId];
  const meta = getGameMeta(gameId);
  const [lbOpen, setLbOpen] = useState(false);

  return (
    <>
      <div className="arcadeTopBar">
        <div className="arcadeTopLeft">
          <Link href="/games" className="arcadeBackLink">
            <ArrowLeft size={16} />
            <span>Arcade</span>
          </Link>
          <select
            className="arcadeGameSelect"
            aria-label="Switch game"
            value={gameId}
            onChange={(event) => router.push(`/games?play=${event.target.value}`)}
          >
            {GAMES_CATALOG.map((game) => (
              <option key={game.id} value={game.id}>{game.title}</option>
            ))}
          </select>
          <div className="arcadeSwitcher" role="navigation" aria-label="Switch game">
            {GAMES_CATALOG.map((game) => (
              <Link
                key={game.id}
                href={`/games?play=${game.id}`}
                className={`arcadeSwitchTab ${game.id === gameId ? "active" : ""}`}
                aria-current={game.id === gameId ? "page" : undefined}
              >
                <span
                  className="arcadeSwitchDot"
                  style={{ background: game.accent }}
                />
                <span>{game.title}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="arcadeTopRight">
          <div className="arcadeBestChip" title={`Best score in ${meta.title}`}>
            <Trophy size={14} />
            <span>Best {record.bestScore.toLocaleString()}</span>
            <MedalPill medal={record.bestMedal} compact />
          </div>
          <button
            type="button"
            className="arcadeRanksBtn"
            onClick={() => {
              onOpenRanks();
              setLbOpen(true);
            }}
            aria-label={`Open ${meta.title} leaderboard`}
          >
            <ListOrdered size={16} />
            <span className="arcadeToolLabel">Ranks</span>
          </button>
          <button
            type="button"
            className={`arcadeGuideBtn ${helpOpen ? "active" : ""}`}
            onClick={onToggleHelp}
            aria-label={helpOpen ? "Close guide" : "How to play guide"}
            aria-pressed={helpOpen}
            title="How to Play (H)"
          >
            <HelpCircle size={16} />
            <span className="arcadeToolLabel">Guide</span>
          </button>
          <button
            type="button"
            className="arcadeIconBtn"
            onClick={() => toggleMuted()}
            aria-label={profile.muted ? "Unmute arcade sound" : "Mute arcade sound"}
            aria-pressed={profile.muted}
          >
            {profile.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </div>

      <LeaderboardModal
        open={lbOpen}
        gameId={gameId}
        onClose={() => setLbOpen(false)}
      />
    </>
  );
}

export function DifficultyPills({
  value,
  onChange,
  disabled = false,
}: {
  value: Difficulty;
  onChange: (d: Difficulty) => void;
  disabled?: boolean;
}) {
  return (
    <div className="arcadePillGroup" role="group" aria-label="Difficulty">
      {DIFFICULTIES.map((d) => (
        <button
          key={d.id}
          type="button"
          disabled={disabled}
          className={`arcadePill ${value === d.id ? "active" : ""}`}
          aria-pressed={value === d.id}
          onClick={() => onChange(d.id)}
          title={d.note}
        >
          {d.label}
        </button>
      ))}
    </div>
  );
}

export function ModePills({
  modes,
  value,
  onChange,
  disabled = false,
}: {
  modes: [string, string];
  value: 0 | 1;
  onChange: (mode: 0 | 1) => void;
  disabled?: boolean;
}) {
  return (
    <div className="arcadePillGroup" role="group" aria-label="Game mode">
      {modes.map((label, idx) => (
        <button
          key={label}
          type="button"
          disabled={disabled}
          className={`arcadePill ${value === idx ? "active" : ""}`}
          aria-pressed={value === idx}
          onClick={() => onChange(idx as 0 | 1)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function LiveMedalBar({
  gameId,
  score,
}: {
  gameId: GameId;
  score: number;
}) {
  const meta = getGameMeta(gameId);
  const info = getNextMedalInfo(gameId, score);
  const maxCrown = meta.thresholds.crown;
  const fillPct = Math.min(100, Math.round((score / Math.max(1, maxCrown)) * 100));

  return (
    <div className="arcadeMedalTrackBar" aria-label="Live medal goal progress">
      <div className="arcadeMedalTrackLabels">
        <span className="arcadeMedalTrackCurrent">
          <MedalPill medal={info.currentMedal} compact />
          <span>
            {info.nextMedal
              ? `Next: ${info.nextMedal.toUpperCase()} · ${info.remaining.toLocaleString()} pts to go`
              : "Crown Medal Threshold Reached!"}
          </span>
        </span>
        <span className="arcadeMedalTrackTarget">
          Crown: {maxCrown.toLocaleString()}
        </span>
      </div>
      <div className="arcadeMedalTrack">
        <div
          className="arcadeMedalTrackFill"
          style={{ width: `${fillPct}%`, background: meta.accent }}
        />
        <i
          className="arcadeMedalTick"
          style={{ left: `${(meta.thresholds.bronze / maxCrown) * 100}%` }}
          title={`Bronze: ${meta.thresholds.bronze}`}
        />
        <i
          className="arcadeMedalTick"
          style={{ left: `${(meta.thresholds.silver / maxCrown) * 100}%` }}
          title={`Silver: ${meta.thresholds.silver}`}
        />
        <i
          className="arcadeMedalTick"
          style={{ left: `${(meta.thresholds.gold / maxCrown) * 100}%` }}
          title={`Gold: ${meta.thresholds.gold}`}
        />
      </div>
    </div>
  );
}

export function HelpDrawer({
  gameId,
  tips,
  onClose,
}: {
  gameId: GameId;
  tips: string[];
  onClose: () => void;
}) {
  const meta = getGameMeta(gameId);
  return (
    <div className="arcadeHelpDrawer" role="region" aria-label="How to play">
      <div className="arcadeHelpHead">
        <div>
          <span className="arcadeHelpTag">{meta.discipline}</span>
          <h3>How to play {meta.title}</h3>
        </div>
        <button
          type="button"
          className="arcadeIconBtn"
          onClick={onClose}
          aria-label="Close instructions"
        >
          <X size={18} />
        </button>
      </div>
      <ul className="arcadeHelpList">
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
      <div className="arcadeHelpFooter">
        <span>
          <strong>Controls:</strong> {meta.controls}
        </span>
        <span>
          <strong>Medals:</strong> Bronze {meta.thresholds.bronze.toLocaleString()} ·
          Silver {meta.thresholds.silver.toLocaleString()} · Gold{" "}
          {meta.thresholds.gold.toLocaleString()} · Crown{" "}
          {meta.thresholds.crown.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

export function PauseOverlay({
  onResume,
  onRestart,
  onOpenHelp,
  onQuit,
  quitLabel = "Quit run",
}: {
  onResume: () => void;
  onRestart: () => void;
  onOpenHelp?: () => void;
  onQuit: () => void;
  quitLabel?: string;
}) {
  const profile = useArcadeProfile();
  return (
    <div className="arcadeOverlay" role="dialog" aria-label="Game paused">
      <div className="arcadeOverlayCard">
        <span className="arcadeOverlayKicker">Paused</span>
        <h3>Catch your breath</h3>
        <p>Press P or Escape to resume, or R to restart your run.</p>
        <div className="arcadeOverlayActions">
          <button type="button" className="arcadeBtnPrimary" onClick={onResume}>
            <Play size={17} fill="currentColor" />
            Resume
          </button>
          <button type="button" className="arcadeBtnGhost" onClick={onRestart}>
            <RotateCcw size={16} />
            Restart
          </button>
          {onOpenHelp && (
            <button type="button" className="arcadeBtnGhost" onClick={onOpenHelp}>
              <BookOpen size={16} />
              Guide
            </button>
          )}
          <button
            type="button"
            className="arcadeBtnGhost"
            onClick={() => toggleMuted()}
          >
            {profile.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            {profile.muted ? "Unmute" : "Mute"}
          </button>
        </div>
        <button type="button" className="arcadeOverlayLink" onClick={onQuit}>
          <ArrowLeft size={14} /> {quitLabel}
        </button>
      </div>
    </div>
  );
}

export function FinishOverlay({
  gameId,
  summary,
  onPlayAgain,
  onQuit,
}: {
  gameId: GameId;
  summary: RunSummary;
  onPlayAgain: () => void;
  onQuit: () => void;
}) {
  const profile = useArcadeProfile();
  const nextId = String((Number(gameId) + 1) % GAMES_CATALOG.length) as GameId;
  const nextMeta = getGameMeta(nextId);
  const [lbOpen, setLbOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const defaultName =
    summary.playerName && summary.playerName !== "Skater"
      ? summary.playerName
      : profile.playerName;
  const nameInput = nameDraft ?? defaultName;
  const [savedName, setSavedName] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (lbOpen) return;
      const active = document.activeElement?.tagName;
      if (active === "INPUT" || active === "TEXTAREA" || active === "BUTTON" || active === "A") {
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPlayAgain();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lbOpen, onPlayAgain]);

  function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    if (!summary.entryId) return;
    updateLeaderboardEntryName(summary.entryId, nameInput);
    setNameDraft(null);
    setSavedName(true);
  }

  return (
    <>
      <div className="arcadeOverlay" role="status" aria-live="polite">
        <div className="arcadeOverlayCard finishCard">
          <div className="arcadeFinishTop">
            <div className={`arcadeGradeBadge grade-${summary.grade}`}>
              {summary.grade}
            </div>
            <div className="arcadeFinishMeta">
              <div className="arcadeFinishPills">
                <MedalPill medal={summary.medal} />
                {summary.isNewBest && (
                  <span className="arcadeNewBest">
                    <Sparkles size={13} /> New Best!
                  </span>
                )}
              </div>
              <h3>{summary.headline}</h3>
              <div className="arcadeFinishScore">
                {summary.score.toLocaleString()} <span>pts</span>
              </div>
            </div>
          </div>

          {summary.rank !== undefined && (
            <div className="arcadeFinishRank">
              <ListOrdered size={15} />
              <strong>
                {summary.rank === 1
                  ? "#1 New Board Leader!"
                  : `Ranked #${summary.rank} on the Board`}
              </strong>
              {summary.beatName && <span>· Beat {summary.beatName}!</span>}
              {summary.nextMedalTarget ? (
                <span className="arcadeFinishNextGoal">
                  · {summary.nextMedalTarget.remaining.toLocaleString()} pts to{" "}
                  {summary.nextMedalTarget.medal.toUpperCase()}
                </span>
              ) : (
                <span className="arcadeFinishNextGoal">· Crown Rank!</span>
              )}
            </div>
          )}

          <div className="arcadeFinishStats">
            {summary.stats.map((st) => (
              <div key={st.label} className="arcadeStatBox">
                <small>{st.label}</small>
                <strong>{st.value}</strong>
              </div>
            ))}
          </div>

          {summary.completedGoals && summary.completedGoals.length > 0 && (
            <div className="arcadeUnlockedList">
              <span>
                <Target size={15} /> Daily Goal
                {summary.completedGoals.length > 1 ? "s" : ""} Completed
                {summary.xpEarned ? ` (+${summary.xpEarned} XP)` : ""}
              </span>
              <div>
                {summary.completedGoals.map((g) => (
                  <div key={g.id} className="arcadeUnlockedChip">
                    <i style={{ background: g.accent }} />
                    <strong>{g.title}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {summary.entryId && (
            <form className="arcadeFinishCallsign" onSubmit={handleSaveName}>
              <label htmlFor="finish-skater-name">
                <User size={13} /> Leaderboard Name
              </label>
              <div>
                <input
                  id="finish-skater-name"
                  type="text"
                  maxLength={20}
                  placeholder="Enter skater name…"
                  value={nameInput}
                  onChange={(e) => {
                    setNameDraft(e.target.value);
                    if (savedName) setSavedName(false);
                  }}
                />
                <button type="submit" className="arcadeBtnSmall">
                  {savedName ? (
                    <>
                      <Check size={13} /> Saved!
                    </>
                  ) : (
                    "Save"
                  )}
                </button>
              </div>
            </form>
          )}

          {summary.newBadges.length > 0 && (
            <div className="arcadeUnlockedList">
              <span>
                <Award size={15} /> Badge{summary.newBadges.length > 1 ? "s" : ""}{" "}
                Unlocked
              </span>
              <div>
                {summary.newBadges.map((b) => (
                  <div key={b.id} className="arcadeUnlockedChip">
                    <i style={{ background: b.accent }} />
                    <strong>{b.title}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="arcadeOverlayActions">
            <button
              type="button"
              className="arcadeBtnPrimary"
              onClick={onPlayAgain}
            >
              <RotateCcw size={17} />
              Play Again
            </button>
            <button
              type="button"
              className="arcadeBtnGhost"
              onClick={() => setLbOpen(true)}
            >
              <ListOrdered size={16} />
              Leaderboard
            </button>
            <Link href={`/games?play=${nextId}`} className="arcadeBtnGhost">
              Next: {nextMeta.title}
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="arcadeFinishLinks">
            {summary.isNewBest && <SaveProgressButton />}
            <button type="button" className="arcadeOverlayLink" onClick={onQuit}>
              <X size={14} /> Close
            </button>
            <Link href="/games" className="arcadeOverlayLink">
              <ArrowLeft size={14} /> All Games
            </Link>
            <Link href="/contact" className="arcadeOverlayLink">
              Skate at Shivaji Park <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      <LeaderboardModal
        open={lbOpen}
        gameId={gameId}
        highlightEntryId={summary.entryId}
        onClose={() => setLbOpen(false)}
      />
    </>
  );
}

export function ArcadeTapButton({
  onPress,
  ...props
}: Omit<ComponentPropsWithoutRef<"button">, "onClick" | "onPointerDown"> & {
  onPress: () => void;
}) {
  return (
    <button
      {...props}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        onPress();
      }}
      onClick={(event) => {
        if (event.detail === 0) onPress();
      }}
    />
  );
}

export function PauseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="arcadeHudPause"
      onClick={onClick}
      aria-label="Pause game"
      title="Pause (P)"
    >
      <Pause size={16} />
    </button>
  );
}

export function BadgeToast({
  badges,
  onDismiss,
}: {
  badges: Achievement[];
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (badges.length === 0) return;
    const t = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(t);
  }, [badges, onDismiss]);

  if (badges.length === 0) return null;
  const first = badges[0];

  return (
    <div className="arcadeToast" role="status" aria-live="polite">
      <div className="arcadeToastIcon" style={{ background: first.accent }}>
        <Award size={18} />
      </div>
      <div>
        <small>
          Badge Unlocked{badges.length > 1 ? ` (+${badges.length - 1})` : ""}
        </small>
        <strong>{first.title}</strong>
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={15} />
      </button>
    </div>
  );
}
