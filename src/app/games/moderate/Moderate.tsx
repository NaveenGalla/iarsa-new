"use client";

import { useState } from "react";
import { moderationApi } from "@/modules/arcade/client";
import type { ModeratedPlayer, PlayerStatus } from "@/modules/arcade/domain/player";
import "../games.css";

const PROBLEMS = {
  denied: "That key is not right.",
  off: "Moderation is not switched on. Set ARCADE_ADMIN_KEY on the Cloudflare Worker first.",
  limited: "Too many requests. Wait a minute, then try again.",
  failed: "Could not reach the server. Try again.",
};

const CHOICES: { status: PlayerStatus; label: string }[] = [
  { status: "shown", label: "Show" },
  { status: "nameless", label: "Hide name" },
  { status: "hidden", label: "Remove from boards" },
];

export default function Moderate() {
  const [key, setKey] = useState("");
  const [search, setSearch] = useState("");
  const [players, setPlayers] = useState<ModeratedPlayer[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load(event: React.FormEvent) {
    event.preventDefault();
    if (!moderationApi) return;
    setBusy(true);
    const result = await moderationApi.list(key, search.trim());
    setBusy(false);
    setPlayers(result.status === "ok" ? result.players : null);
    setMessage(result.status === "ok" ? "" : PROBLEMS[result.status]);
  }

  async function change(player: ModeratedPlayer, status: PlayerStatus) {
    if (!moderationApi) return;
    setBusy(true);
    const result = await moderationApi.setStatus(key, player.id, status);
    setBusy(false);
    if (result !== "ok") {
      setMessage(PROBLEMS[result]);
      return;
    }
    setPlayers((list) => list?.map((p) => (p.id === player.id ? { ...p, status } : p)) ?? null);
    setMessage(`Saved: ${player.name}.`);
  }

  return (
    <div className="arcadeRoot">
      <section className="arcadeLbSection" aria-label="Arcade moderation">
        <div className="arcadeLbHeader">
          <h1 className="arcadeModTitle">Arcade Moderation</h1>
        </div>
        {!moderationApi ? (
          <p>This version of the site has no shared leaderboard to moderate.</p>
        ) : (
          <>
            <p>
              <strong>Hide name</strong> keeps the score and shows the player as Skater, even if they
              rename. <strong>Remove from boards</strong> hides the player completely. Neither
              touches their progress, and both can be undone with <strong>Show</strong>.
            </p>
            <form className="arcadeSaveChoice" onSubmit={load}>
              <div className="arcadeSaveGrid">
                <div>
                  <label htmlFor="mod-key">Moderator key</label>
                  <input
                    id="mod-key"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={key}
                    onChange={(event) => setKey(event.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="mod-search">Name contains</label>
                  <input
                    id="mod-search"
                    type="search"
                    maxLength={20}
                    placeholder="Empty for the top 100"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>
              </div>
              <button type="submit" className="arcadeBtnSmall lightBtn" disabled={busy}>
                {busy ? "Working…" : "Find players"}
              </button>
            </form>
            <p role="status">{message}</p>
            {players?.length === 0 && <p>No players found.</p>}
            {players && players.length > 0 && (
              <ul className="arcadeModList">
                {players.map((player) => (
                  <li key={player.id}>
                    <div>
                      <strong>{player.name}</strong>
                      <small>
                        Remix {player.remixBest.toLocaleString()} · Slalom{" "}
                        {player.slalomBest.toLocaleString()} · last saved{" "}
                        {new Date(player.updatedAt).toLocaleDateString()}
                      </small>
                    </div>
                    <div className="arcadePillGroup" role="group" aria-label={`Show or hide ${player.name}`}>
                      {CHOICES.map(({ status, label }) => (
                        <button
                          key={status}
                          type="button"
                          className={`arcadePill ${player.status === status ? "active" : ""}`}
                          aria-pressed={player.status === status}
                          disabled={busy}
                          onClick={() => change(player, status)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
