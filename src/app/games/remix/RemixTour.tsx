"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Flame, Lock, Play, Star } from "lucide-react";
import { useDailyGoals } from "../goals";
import { useArcadeProfile } from "../storage";
import { getGameMeta, type Achievement } from "../types";
import { starCount } from "../slalom/progress";
import { ArcadeTopBar, GameGuideModal, ModePills } from "../ui/ArcadeShell";
import { useFullStage } from "../ui/fullStage";
import { dailyRemix, dailyStreak, type DailyRemix } from "./daily";
import { isSongOpen } from "./progress";
import { RemixShow } from "./RemixShow";
import { SONGS, VENUES, type Song } from "./songs";
import "../slalom/slalom.css";
import "./remix.css";

export default function RemixTour({
  onBadgesUnlocked,
}: {
  onBadgesUnlocked: (badges: Achievement[]) => void;
}) {
  const router = useRouter();
  const { songs, daily } = useArcadeProfile();
  const today = dailyRemix(useDailyGoals().dateKey);
  const streak = dailyStreak(daily, today.date);
  const doneToday = daily?.date === today.date;
  const meta = getGameMeta("0");
  const [playing, setPlaying] = useState<Song | null>(null);
  // Kept as it was started, so a run that passes midnight counts for its own day.
  const [playingDaily, setPlayingDaily] = useState<DailyRemix | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  useFullStage(playing !== null || playingDaily !== null);

  const next =
    SONGS.find((song) => isSongOpen(songs, song.id) && !songs[song.id]?.stars) ??
    SONGS.find((song) => isSongOpen(songs, song.id) && songs[song.id]?.stars !== 7);
  const main = next ?? SONGS[0];
  const following = playing ? SONGS[SONGS.indexOf(playing) + 1] : undefined;
  const started = Object.keys(songs).length > 0;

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
            value={0}
            onChange={(mode) => {
              if (mode === 1) router.push("/games?play=0&mode=1");
            }}
          />
        </div>
      </div>
      <GameGuideModal open={helpOpen} gameId="0" onClose={() => setHelpOpen(false)} />

      <section className="lvHero rxHero">
        <div>
          <span>{VENUES[main.venue - 1].name}</span>
          <h2>{main.name}</h2>
          <p>{main.about}</p>
        </div>
        <button type="button" className="arcadeBtnPrimary lvPlay" onClick={() => setPlaying(main)}>
          <Play size={20} fill="currentColor" />
          {songs[main.id]?.stars ? "Play again" : started ? "Continue tour" : "Start the tour"}
        </button>
      </section>

      <section className="lvHero rxDaily" aria-labelledby="daily-remix">
        <div>
          <span>
            Daily remix
            {streak > 0 && (
              <b className="rxStreak">
                <Flame size={15} aria-hidden="true" /> {streak} day streak
              </b>
            )}
          </span>
          <h2 id="daily-remix">{today.base.name} · {today.twist.name}</h2>
          <p>
            {today.twist.about}{" "}
            {doneToday
              ? `Done for today, best ${daily.best.toLocaleString()}.`
              : "Same remix for everyone, today only."}
          </p>
        </div>
        <button
          type="button"
          className={`${doneToday ? "arcadeBtnGhost" : "arcadeBtnPrimary"} lvPlay`}
          onClick={() => setPlayingDaily(today)}
        >
          <Play size={20} fill="currentColor" />
          {doneToday ? "Beat your best" : "Play today’s remix"}
        </button>
      </section>

      <div className="lvWorlds">
        {VENUES.map((venue) => {
          const list = SONGS.filter((song) => song.venue === venue.id);
          const earned = list.reduce((sum, song) => sum + starCount(songs[song.id]?.stars ?? 0), 0);
          return (
            <section key={venue.id} className={`lvWorld rxVenue${venue.id}`}>
              <header>
                <div>
                  <small>Venue {venue.id}</small>
                  <h3>{venue.name}</h3>
                  <p>{venue.about}</p>
                </div>
                <strong>
                  {list.length ? (
                    <>
                      <Star size={16} className="on" /> {earned} / {list.length * 3}
                    </>
                  ) : (
                    "Coming soon"
                  )}
                </strong>
              </header>
              {list.length > 0 && (
                <ol className="rxSongs">
                  {list.map((song) => {
                    const open = isSongOpen(songs, song.id);
                    const record = songs[song.id];
                    const before = SONGS[SONGS.indexOf(song) - 1];
                    return (
                      <li key={song.id}>
                        <button
                          type="button"
                          className={`lvCard${song === next ? " next" : ""}`}
                          disabled={!open}
                          onClick={() => setPlaying(song)}
                        >
                          <span className="lvNumber">
                            {open ? SONGS.indexOf(song) + 1 : <Lock size={18} aria-hidden="true" />}
                          </span>
                          <span className="lvName">{song.name}</span>
                          <span className="lvAbout">
                            {open ? song.about : `Finish ${before?.name} first`}
                          </span>
                          {open && (
                            <span
                              className="lvStars"
                              role="img"
                              aria-label={`${starCount(record?.stars ?? 0)} of 3 stars`}
                            >
                              {[1, 2, 4].map((bit) => (
                                <Star
                                  key={bit}
                                  size={18}
                                  className={(record?.stars ?? 0) & bit ? "on" : ""}
                                  aria-hidden="true"
                                />
                              ))}
                            </span>
                          )}
                          <small>
                            {record?.bestScore
                              ? `Best ${record.bestScore.toLocaleString()} · ${record.bestAccuracy}%`
                              : `${song.bpm} BPM`}
                          </small>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </div>

      {playingDaily && (
        <DailyShow remix={playingDaily} onQuit={() => setPlayingDaily(null)} onBadgesUnlocked={onBadgesUnlocked} />
      )}
      {playing && (
        <RemixShow
          key={playing.id}
          song={playing}
          onQuit={() => setPlaying(null)}
          onNext={following ? () => setPlaying(following) : undefined}
          onBadgesUnlocked={onBadgesUnlocked}
        />
      )}
    </div>
  );
}

function DailyShow({
  remix,
  ...rest
}: {
  remix: DailyRemix;
  onQuit: () => void;
  onBadgesUnlocked: (badges: Achievement[]) => void;
}) {
  const [day] = useState({ date: remix.date, twist: remix.twist.name });
  return <RemixShow kind="daily" day={day} song={remix.song} {...rest} />;
}
