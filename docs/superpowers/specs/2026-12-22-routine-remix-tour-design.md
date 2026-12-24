# Routine Remix: the tour

Status: direction approved ("Build the tour"). Items marked **(call)** are proposals, not things the user asked for.

## Why

Routine Remix feels plain and nobody is pulled back to it. Beat Flow notes are random, land 0.15-0.5s off the music's beat, and missing costs nothing.

## Goals

1. Songs worth mastering: designed notes that follow a real melody, so taps play the tune.
2. Something at stake, something to unlock, and an instant retry.
3. A stage that reacts to how well you play.
4. Existing scores, medals, badges and XP survive.

Not in scope: recorded music, accounts, syncing between devices.

## Approaches

| Approach | Trade-off |
|---|---|
| **Tour of songs with stars (chosen by the user)** | More content to write, but gives mastery and progress |
| One endless show that speeds up | Smaller, but little to come back for |
| New effects on the current modes | Quickest, but leaves random, off-beat notes |

## Design

- 9 songs in 3 venues: Practice Rink, City Show, Nationals Night. Passing a song opens the next.
- **Notes:** taps, holds, doubles (two pads together) and quick runs. Times come from the song's beat grid, never from a separate clock.
- **Crowd meter:** starts at 60 of 100. Hits fill it, misses drain it, empty ends the show. After 3 failed shows it drains at half speed, with all stars still available. **(call)**
- **Fever:** fills with good timing. When full, the player chooses when to fire it: double points for 4 bars.
- **Copy the Coach:** the coach shows a bar of moves, then the notes come back as "?" and the player repeats them from memory.
- **Judges (Nationals Night only):** three judges mark each part out of 10, and the result shows their averages. Marks are for show: they do not change score or stars. **(call)**
- **Stars:** finish the show, reach 80% accuracy, meet the song's own target (Perfects, combo, coach moves, long holds or Fevers). The result shows how close a missed star was.
- **Score:** Practice Rink tops out around gold; Crown needs later venues. Medal thresholds do not change. **(call)**
- **Modes:** Tour replaces Beat Flow and is the default. Choreo Memory is the second mode.
- **Saves:** a new `songs` field in the saved profile, same storage key.
- **Reduced motion:** no shake, flashes or spinning rays.
- **Daily remix:** the same song and twist for everyone that day, worked out from the player's local date. Monday to Wednesday uses Practice Rink songs, Thursday to Saturday City Show, Sunday Nationals Night. It is open even if the song is still locked, and never changes tour stars. Finishing on consecutive days builds a streak. **(call)**
- **Twists:** Vanishing Notes, Fast Forward, Mirror Rink, Tough Crowd, Fever Night. **(call)**
- **Choreo Memory:** runs on the tour's engine as 8 rounds of Copy the Coach, one move per beat, from 3 moves up to 10. Hearts (3, 2 or 1 by level) replace the crowd meter, a round costs one heart at most, and timing is judged more kindly than in a song. Each run is a new routine. The old "replay demo" button is gone because the music never stops. **(call)**

## Build order

1. Rules, music, stage, song map and Practice Rink (3 songs). **Stop here for the user to play it.**
2. City Show and Nationals Night (6 songs). Built 2026-12-22.
3. Daily remix, Choreo Memory timing and visuals, removal of the old Beat Flow code, final guide text. Built 2026-12-22.

## Checking it works

- Rules run without a browser. An automatic player must earn all 3 stars on every song; doing nothing must fail.
- Every note sits on the beat grid, and no moment needs three fingers.
- Play in the browser at desktop and phone sizes.
