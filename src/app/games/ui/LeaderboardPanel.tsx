"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArcadeModal } from "./ArcadeModal";
import {
  Check,
  Crown,
  Flame,
  Info,
  ListOrdered,
  Play,
  Target,
  Trophy,
  User,
  Users,
} from "lucide-react";
import {
  fetchGlobalLeaderboard,
  getGameLeaderboard,
  getOverallLeaderboard,
  hasGlobalLeaderboardConfig,
  renameLocalPlayerEntries,
  togglePracticeTargetsPref,
  useLocalLeaderboard,
  usePracticeTargetsPref,
} from "../leaderboard";
import type { Period } from "@/modules/arcade/domain/leaderboard";
import { usePlayerIdentity } from "../player";
import { useArcadeProfile } from "../storage";
import {
  DIFFICULTIES,
  GAMES_CATALOG,
  type Difficulty,
  type GameId,
  type LeaderboardEntry,
  type Medal,
} from "../types";
import { MedalPill } from "./ArcadeShell";

type LeaderboardTab = "overall" | GameId;

function monogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function sourceLabel(source: "player" | "academy" | "global"): string {
  if (source === "player") return "YOU";
  if (source === "global") return "GLOBAL";
  return "TARGET";
}

function sourceTitle(source: "player" | "academy" | "global"): string {
  if (source === "player") return "Your best run";
  if (source === "global") return "Shared by another player";
  return "Built-in sample practice target";
}

function overallMedal(medalsCount: number): Medal {
  if (medalsCount >= GAMES_CATALOG.length) return "gold";
  return medalsCount > 0 ? "bronze" : "none";
}

export function LeaderboardPanel({
  initialTab = "overall",
  compact = false,
  highlightEntryId,
}: {
  initialTab?: LeaderboardTab;
  compact?: boolean;
  highlightEntryId?: string;
}) {
  const profile = useArcadeProfile();
  const localEntries = useLocalLeaderboard();
  const includeBenchmarks = usePracticeTargetsPref();
  const [tab, setTab] = useState<LeaderboardTab>(initialTab);
  const [diffFilter, setDiffFilter] = useState<Difficulty | "all">("all");
  const [period, setPeriod] = useState<Period>("all");
  const player = usePlayerIdentity();
  const [remoteEntries, setRemoteEntries] = useState<LeaderboardEntry[]>([]);

  const [callsignDraft, setCallsignDraft] = useState<string | null>(null);
  const callsignInput = callsignDraft ?? profile.playerName;
  const [callsignSaved, setCallsignSaved] = useState(false);

  const globalEnabled = hasGlobalLeaderboardConfig();

  const isOverall = tab === "overall";
  // The revision goes up when a save lands, so the board picks up the player's new score.
  const revision = player?.revision;

  useEffect(() => {
    if (!globalEnabled) return;
    let active = true;
    fetchGlobalLeaderboard({
      period,
      ...(tab === "overall"
        ? {}
        : { gameId: tab, difficulty: diffFilter === "all" ? undefined : diffFilter }),
    }).then((rows) => {
      if (active) setRemoteEntries(rows);
    });
    return () => {
      active = false;
    };
  }, [globalEnabled, tab, period, diffFilter, revision]);

  const boardOptions = { includeBenchmarks, remoteEntries, playerId: player?.id, period };
  const allOverallRows = isOverall ? getOverallLeaderboard(localEntries, boardOptions) : [];
  const allGameRows = !isOverall
    ? getGameLeaderboard(tab, localEntries, { ...boardOptions, difficulty: diffFilter })
    : [];

  const overallRows = allOverallRows.slice(0, 12);
  const gameRows = allGameRows.slice(0, 12);

  // Player standing summary on active board
  const playerOverall = isOverall
    ? allOverallRows.find((r) => r.source === "player")
    : undefined;
  const playerGame = !isOverall
    ? allGameRows.find((r) => r.entry.source === "player")
    : undefined;

  const standingText = (() => {
    if (isOverall && playerOverall) {
      if (playerOverall.rank === 1) {
        return `Your Standing: #1 Overall (${playerOverall.totalScore.toLocaleString()} pts)`;
      }
      const ahead = allOverallRows[playerOverall.rank - 2];
      const gap = ahead ? Math.max(1, ahead.totalScore - playerOverall.totalScore + 1) : 0;
      return `Your Standing: #${playerOverall.rank} (${playerOverall.totalScore.toLocaleString()} pts)${
        ahead ? ` · ${gap.toLocaleString()} pts to pass ${ahead.playerName}` : ""
      }`;
    }
    if (!isOverall && playerGame) {
      if (playerGame.rank === 1) {
        return `Your Best: #1 (${playerGame.entry.score.toLocaleString()} pts)`;
      }
      const ahead = allGameRows[playerGame.rank - 2];
      const gap = ahead ? Math.max(1, ahead.entry.score - playerGame.entry.score + 1) : 0;
      return `Your Best: #${playerGame.rank} (${playerGame.entry.score.toLocaleString()} pts)${
        ahead ? ` · ${gap.toLocaleString()} pts to pass ${ahead.entry.playerName}` : ""
      }`;
    }
    return null;
  })();

  const podiumRows = isOverall
    ? overallRows.slice(0, 3)
    : gameRows.slice(0, 3);
  const restRows = isOverall ? overallRows.slice(3) : gameRows.slice(3);

  function saveCallsign(e: React.FormEvent) {
    e.preventDefault();
    renameLocalPlayerEntries(callsignInput);
    setCallsignDraft(null);
    setCallsignSaved(true);
    window.setTimeout(() => setCallsignSaved(false), 1800);
  }

  function toggleBenchmarks() {
    togglePracticeTargetsPref();
  }

  return (
    <section
      className={`arcadeLbSection ${compact ? "isCompact" : ""}`}
      aria-label="Arcade leaderboards"
    >
      <div className="arcadeLbHeader">
        <div>
          <span className="arcadeHubKicker">
            <ListOrdered size={15} />
            {globalEnabled
              ? "Global & Local Standings"
              : "Device Rankings & Practice Targets"}
          </span>
          <h2>Arcade Leaderboards</h2>
        </div>

        {!compact && (
          <form className="arcadeCallsignForm" onSubmit={saveCallsign}>
            <label htmlFor="arcade-callsign" className="sr-only">
              Skater callsign
            </label>
            <div className="arcadeCallsignInputWrap">
              <User size={14} />
              <input
                id="arcade-callsign"
                type="text"
                maxLength={20}
                placeholder="Your skater name…"
                value={callsignInput}
                onChange={(e) => {
                  setCallsignDraft(e.target.value);
                  if (callsignSaved) setCallsignSaved(false);
                }}
              />
            </div>
            <button type="submit" className="arcadeBtnSmall lightBtn">
              {callsignSaved ? (
                <>
                  <Check size={14} /> Saved
                </>
              ) : (
                "Set Name"
              )}
            </button>
          </form>
        )}
      </div>

      <div className="arcadeLbNotice" role="note">
        <Info size={15} />
        <span>
          {globalEnabled ? (
            <>
              Each player’s best score, shared by everyone who plays. Please use a
              nickname, not your full name. Rows tagged <strong>TARGET</strong> are sample practice benchmarks.
            </>
          ) : (
            <>
              Your scores are saved locally on this device. Rows tagged{" "}
              <strong>TARGET</strong> are built-in sample practice benchmarks to
              chase — switch <strong>Practice Targets Off</strong> to view only
              your runs.
            </>
          )}
        </span>
      </div>

      <div className="arcadeLbTabs" role="tablist" aria-label="Leaderboard boards">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "overall"}
          className={`arcadeLbTab ${tab === "overall" ? "active" : ""}`}
          onClick={() => setTab("overall")}
        >
          <Trophy size={14} />
          All-Rounder
        </button>
        {GAMES_CATALOG.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={tab === g.id}
            className={`arcadeLbTab ${tab === g.id ? "active" : ""}`}
            onClick={() => setTab(g.id)}
          >
            <span
              className="arcadeSwitchDot"
              style={{ background: g.accent }}
            />
            {g.title}
          </button>
        ))}
      </div>

      <div className="arcadeLbToolbar">
        {!isOverall ? (
          <div
            className="arcadePillGroup"
            role="group"
            aria-label="Filter by difficulty"
          >
            <button
              type="button"
              className={`arcadePill ${diffFilter === "all" ? "active" : ""}`}
              onClick={() => setDiffFilter("all")}
            >
              All
            </button>
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`arcadePill ${diffFilter === d.id ? "active" : ""}`}
                onClick={() => setDiffFilter(d.id)}
              >
                {d.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="arcadeLbSubNote">
            Combined best scores across both games
          </span>
        )}

        <div className="arcadePillGroup" role="group" aria-label="Filter by time">
          {(["all", "month"] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={`arcadePill ${period === id ? "active" : ""}`}
              aria-pressed={period === id}
              onClick={() => setPeriod(id)}
            >
              {id === "all" ? "All Time" : "This Month"}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`arcadeBenchToggle ${includeBenchmarks ? "active" : ""}`}
          onClick={toggleBenchmarks}
          aria-pressed={includeBenchmarks}
        >
          <Users size={14} />
          Practice Targets: {includeBenchmarks ? "On" : "Off"}
        </button>
      </div>

      {standingText && (
        <div className="arcadeStandingChip">
          <Target size={14} />
          <span>{standingText}</span>
        </div>
      )}

      {(isOverall ? overallRows.length === 0 : gameRows.length === 0) ? (
        <div className="arcadeLbEmpty">
          <Trophy size={28} />
          <h3>{period === "month" ? "No runs this month yet" : "No personal runs recorded yet"}</h3>
          <p>
            Play a run to post your own score on this board, or switch{" "}
            <strong>Practice Targets: On</strong> to benchmark against sample
            academy targets.
          </p>
          <Link
            href={isOverall ? "/games?play=0" : `/games?play=${tab}`}
            className="arcadeBtnPrimary"
          >
            <Play size={16} fill="currentColor" /> Play Now
          </Link>
        </div>
      ) : (
        <>
          {/* Top-3 Podium */}
          <div className="arcadePodium">
            {podiumRows.map((row) => {
              if (isOverall) {
                const r = row as (typeof overallRows)[number];
                return (
                  <div
                    key={r.key}
                    className={`arcadePodiumCard rank-${r.rank} ${
                      r.source === "player" ? "isPlayer" : ""
                    }`}
                  >
                    <div className="arcadePodiumHead">
                      <span className="arcadePodiumRank">
                        {r.rank === 1 ? <Crown size={15} /> : `#${r.rank}`}
                      </span>
                      <span
                        className={`arcadeSourceTag src-${r.source}`}
                        title={sourceTitle(r.source)}
                      >
                        {sourceLabel(r.source)}
                      </span>
                    </div>
                    <div className="arcadePodiumAvatar">
                      {monogram(r.playerName)}
                    </div>
                    <strong>{r.playerName}</strong>
                    <div className="arcadePodiumScore">
                      {r.totalScore.toLocaleString()} <small>pts</small>
                    </div>
                    <div className="arcadePodiumMeta">
                      <span>{r.gamesPlayed} / {GAMES_CATALOG.length} games</span>
                      <MedalPill medal={overallMedal(r.medals)} compact />
                    </div>
                  </div>
                );
              }

              const gr = row as (typeof gameRows)[number];
              const e = gr.entry;
              return (
                <div
                  key={e.id}
                  className={`arcadePodiumCard rank-${gr.rank} ${
                    e.source === "player" ? "isPlayer" : ""
                  } ${highlightEntryId === e.id ? "isHighlighted" : ""}`}
                >
                  <div className="arcadePodiumHead">
                    <span className="arcadePodiumRank">
                      {gr.rank === 1 ? <Crown size={15} /> : `#${gr.rank}`}
                    </span>
                    <span
                      className={`arcadeSourceTag src-${e.source}`}
                      title={sourceTitle(e.source)}
                    >
                      {sourceLabel(e.source)}
                    </span>
                  </div>
                  <div className="arcadePodiumAvatar">
                    {monogram(e.playerName)}
                  </div>
                  <strong>{e.playerName}</strong>
                  <div className="arcadePodiumScore">
                    {e.score.toLocaleString()} <small>pts</small>
                  </div>
                  <div className="arcadePodiumMeta">
                    <span>
                      {e.modeLabel} · {e.difficulty}
                    </span>
                    <MedalPill medal={e.medal} compact />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ranked List #4..#12 */}
          {restRows.length > 0 && (
            <div className="arcadeLbList" role="list">
              {restRows.map((row) => {
                if (isOverall) {
                  const r = row as (typeof overallRows)[number];
                  return (
                    <div
                      key={r.key}
                      role="listitem"
                      className={`arcadeLbRow ${
                        r.source === "player" ? "isPlayer" : ""
                      }`}
                    >
                      <span className="arcadeLbRank">#{r.rank}</span>
                      <div className="arcadeLbIdentity">
                        <strong>{r.playerName}</strong>
                        <span
                          className={`arcadeSourceTag src-${r.source}`}
                          title={sourceTitle(r.source)}
                        >
                          {sourceLabel(r.source)}
                        </span>
                      </div>
                      <div className="arcadeLbMeta">
                        <span>{r.gamesPlayed}/{GAMES_CATALOG.length} games</span>
                        <span>{r.medals} medals</span>
                      </div>
                      <div className="arcadeLbTrailing">
                        <MedalPill medal={overallMedal(r.medals)} compact />
                        <strong className="arcadeLbScore">
                          {r.totalScore.toLocaleString()}
                        </strong>
                      </div>
                    </div>
                  );
                }

                const gr = row as (typeof gameRows)[number];
                const e = gr.entry;
                return (
                  <div
                    key={e.id}
                    role="listitem"
                    className={`arcadeLbRow ${
                      e.source === "player" ? "isPlayer" : ""
                    } ${highlightEntryId === e.id ? "isHighlighted" : ""}`}
                  >
                    <span className="arcadeLbRank">#{gr.rank}</span>
                    <div className="arcadeLbIdentity">
                      <strong>{e.playerName}</strong>
                      <span
                        className={`arcadeSourceTag src-${e.source}`}
                        title={sourceTitle(e.source)}
                      >
                        {sourceLabel(e.source)}
                      </span>
                    </div>
                    <div className="arcadeLbMeta">
                      <span>{e.modeLabel}</span>
                      <span>{e.difficulty}</span>
                      {e.maxStreak > 0 && (
                        <span className="arcadeLbStreak">
                          <Flame size={12} /> {e.maxStreak}×
                        </span>
                      )}
                    </div>
                    <div className="arcadeLbTrailing">
                      <MedalPill medal={e.medal} compact />
                      <strong className="arcadeLbScore">
                        {e.score.toLocaleString()}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function LeaderboardModal({
  open,
  gameId,
  highlightEntryId,
  onClose,
}: {
  open: boolean;
  gameId: GameId;
  highlightEntryId?: string;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <ArcadeModal
      label="Leaderboard"
      closeLabel="Close leaderboard"
      onClose={onClose}
    >
      <LeaderboardPanel
        key={gameId}
        initialTab={gameId}
        compact
        highlightEntryId={highlightEntryId}
      />
    </ArcadeModal>
  );
}
