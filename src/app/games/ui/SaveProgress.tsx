"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, Save } from "lucide-react";
import { formatCode } from "@/modules/arcade/domain/player";
import { hasGlobalLeaderboardConfig } from "../leaderboard";
import { findPlayer, switchPlayer, usePlayerIdentity, type FindResult } from "../player";
import { useArcadeProfile } from "../storage";
import { ArcadeModal } from "./ArcadeModal";

type Found = Extract<FindResult, { status: "found" }>;

const PROBLEMS: Record<Exclude<FindResult["status"], "found">, string> = {
  invalid: "That code is not complete. It has 20 letters and numbers after SKATE.",
  current: "This device already uses that code.",
  missing: "No player has that code. Check each letter and try again.",
  limited: "Too many tries. Wait a minute, then try again.",
  failed: "Could not reach the server. Check your connection and try again.",
};

function RecoveryCode({ code }: { code: string }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = formatCode(code);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard blocked, so show the code to be written down instead.
      setShown(true);
    }
  }

  return (
    <>
      <code className="arcadeSaveCode">{shown ? text : text.replace(/-.*/, "-••••-••••-••••-••••-••••")}</code>
      <div className="arcadeSaveActions">
        <button type="button" className="arcadeBtnSmall lightBtn" onClick={() => setShown(!shown)}>
          {shown ? <EyeOff size={14} /> : <Eye size={14} />} {shown ? "Hide code" : "Show code"}
        </button>
        <button type="button" className="arcadeBtnSmall lightBtn" onClick={copy}>
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy code"}
        </button>
      </div>
    </>
  );
}

function SaveProgress() {
  const player = usePlayerIdentity();
  const profile = useArcadeProfile();
  const [input, setInput] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [previousCode, setPreviousCode] = useState<string>();

  async function finish(target: Found, mode: "combine" | "replace") {
    setBusy(true);
    const result = await switchPlayer(target, mode);
    setBusy(false);
    if (!result.switched) {
      setMessage("Could not save this device’s progress first, so nothing was changed. Try again.");
      return;
    }
    setPreviousCode(result.previousCode);
    setFound(null);
    setInput("");
    setMessage(`Welcome back, ${target.player.name}. Your progress is on this device.`);
  }

  async function restore(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const result = await findPlayer(input);
    setBusy(false);
    if (result.status !== "found") setMessage(PROBLEMS[result.status]);
    else if (profile.totalRuns > 0) setFound(result);
    else await finish(result, "replace");
  }

  return (
    <>
      {found ? (
        <div className="arcadeSaveChoice">
          <h3>Found {found.player.name}. Who played on this device?</h3>
          <p>
            This device already has {profile.totalRuns}{" "}
            {profile.totalRuns === 1 ? "run" : "runs"}
            {profile.playerName ? ` by ${profile.playerName}` : ""}.
          </p>
          <div className="arcadeSaveActions">
            <button
              type="button"
              className="arcadeBtnSmall lightBtn"
              disabled={busy}
              onClick={() => finish(found, "combine")}
            >
              Me: add those runs to {found.player.name}
            </button>
            <button
              type="button"
              className="arcadeBtnSmall lightBtn"
              disabled={busy}
              onClick={() => finish(found, "replace")}
            >
              Someone else: keep them separate
            </button>
            <button
              type="button"
              className="arcadeBtnSmall lightBtn"
              disabled={busy}
              onClick={() => {
                setFound(null);
                setMessage("");
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="arcadeSaveGrid">
          <div>
            <h3>Your recovery code</h3>
            {player?.id ? (
              <>
                <p>
                  Write this down or send it to yourself. Anyone with this code can play as you, and
                  we cannot replace it if you lose it.
                </p>
                <RecoveryCode key={player.code} code={player.code} />
              </>
            ) : (
              <p>
                {profile.totalRuns > 0
                  ? "Your progress is on this device but not saved online yet. Your code appears here once it is."
                  : "Play one run and your code appears here."}
              </p>
            )}
          </div>
          <form onSubmit={restore}>
            <h3>
              <label htmlFor="arcade-restore-code">Have a code from another device?</label>
            </h3>
            <input
              id="arcade-restore-code"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={60}
              placeholder="SKATE-…"
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
            <button type="submit" className="arcadeBtnSmall lightBtn" disabled={busy || !input.trim()}>
              <KeyRound size={14} /> {busy ? "Checking…" : "Bring back my progress"}
            </button>
          </form>
        </div>
      )}
      <p role="status">{message}</p>
      {previousCode && (
        <div className="arcadeSaveChoice">
          <p>The progress that was on this device is saved under its own code. Keep it for that player.</p>
          <RecoveryCode key={previousCode} code={previousCode} />
        </div>
      )}
    </>
  );
}

export function SaveProgressPanel() {
  if (!hasGlobalLeaderboardConfig()) return null;
  return (
    <section className="arcadeLbSection" aria-label="Save your progress">
      <div className="arcadeLbHeader">
        <div>
          <span className="arcadeHubKicker">
            <Save size={15} /> No login needed
          </span>
          <h2>Save Your Progress</h2>
        </div>
      </div>
      <SaveProgress />
    </section>
  );
}

/** Opens the recovery code from a results screen. */
export function SaveProgressButton() {
  const [open, setOpen] = useState(false);
  if (!hasGlobalLeaderboardConfig()) return null;
  return (
    <>
      <button type="button" className="arcadeOverlayLink" onClick={() => setOpen(true)}>
        <Save size={14} /> Save your progress
      </button>
      {open && (
        <ArcadeModal
          label="Save your progress"
          closeLabel="Close save your progress"
          onClose={() => setOpen(false)}
        >
          <div className="arcadeLbHeader">
            <h2>Save Your Progress</h2>
          </div>
          <SaveProgress />
        </ArcadeModal>
      )}
    </>
  );
}
