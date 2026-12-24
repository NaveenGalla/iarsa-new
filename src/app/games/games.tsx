"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import ArcadeHub from "./ArcadeHub";
import ChoreoMemory from "./remix/ChoreoMemory";
import RemixTour from "./remix/RemixTour";
import SlalomEndless from "./slalom/SlalomEndless";
import SlalomLevels from "./slalom/SlalomLevels";
import { useArcadeSync } from "./player";
import { BadgeToast } from "./ui/ArcadeShell";
import type { Achievement } from "./types";
import "./games.css";

export default function Games() {
  useArcadeSync();
  const searchParams = useSearchParams();
  const game = searchParams.get("play");
  const runConfig = `${game}:${searchParams.get("mode")}:${searchParams.get("difficulty")}`;
  const [toastBadges, setToastBadges] = useState<Achievement[]>([]);

  const handleBadgesUnlocked = useCallback((badges: Achievement[]) => {
    setToastBadges(badges);
  }, []);

  const dismissToast = useCallback(() => {
    setToastBadges([]);
  }, []);

  let view: React.ReactNode;
  if (game === "0") {
    view =
      searchParams.get("mode") === "1" ? (
        <ChoreoMemory key={runConfig} onBadgesUnlocked={handleBadgesUnlocked} />
      ) : (
        <RemixTour onBadgesUnlocked={handleBadgesUnlocked} />
      );
  } else if (game === "1") {
    view =
      searchParams.get("mode") === "1" ? (
        <SlalomEndless key={runConfig} onBadgesUnlocked={handleBadgesUnlocked} />
      ) : (
        <SlalomLevels onBadgesUnlocked={handleBadgesUnlocked} />
      );
  } else {
    view = <ArcadeHub />;
  }

  return (
    <div className="arcadeRoot">
      {view}
      <BadgeToast badges={toastBadges} onDismiss={dismissToast} />
    </div>
  );
}
