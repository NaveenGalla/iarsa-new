# Shivaji Park World 1 Implementation Plan

> **For agentic workers:** execute task by task with superpowers:executing-plans.

**Goal:** Full-screen play for all three games, and a new level-based Shivaji Park game with World 1 playable end to end.

**Architecture:** Game rules live in plain TypeScript with no browser or Three.js imports, so Node can test them. A scene module draws the rules' state with Three.js. A React component owns input, HUD, map and saving.

**Tech stack:** Next 16 static export, React 19, Three.js 0.187, `node --test`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-22-shivaji-park-levels-design.md` (build order steps 1 to 3; steps 4 and 5 get their own plan after the user has played World 1)

## Global constraints

- Storage key stays `iarsa_arcade_v2`; old profiles load unchanged.
- Medal thresholds stay 1,500 / 2,800 / 4,200 / 5,600. World 1 tops out near silver.
- Levels run 40 to 75 seconds. Three hearts; assisted tries have five and earn only star 1.
- Most of `src/app/games` is untracked: edit in place, never discard. Commit only when the user asks.
- Endless keeps the existing `Slalom3D.tsx` until step 4.

## Review focus

- Key held while the window loses focus: skater must not keep steering after resume.
- Second finger down while dragging: jumps, and lifting it must not break the drag.
- A long frame after a tab switch: no tunnelling through cones.
- Saved level data that is malformed: ignored, and the rest of the profile survives.
- Replaying a level with a worse result: earned stars and best score never go down.

## Files

| File | Purpose |
|---|---|
| `slalom/engine.ts` | State, movement, hits, grazes, gates, score |
| `slalom/levels.ts` | World and level data, course builder |
| `slalom/progress.ts` | Stars, unlocks, sanitising saved progress |
| `slalom/props.ts` | Three.js props, moved out of `Slalom3D.tsx` |
| `slalom/scene.ts` | Draws a run |
| `slalom/SlalomLevels.tsx`, `slalom/slalom.css` | Input, HUD, map, results |
| `ui/fullStage.ts` | Scroll lock and `viewScale` for all games |
| `tests/slalom.test.mjs` | Rules, bot, progress |

## Interfaces

```ts
// engine.ts
createRun(course: Course, opts?: { hearts?: number }): Run
stepRun(run: Run, input: { steer: number; targetX: number | null; jump: boolean }, dt: number): GameEvent[]
// levels.ts
LEVELS: Level[]; WORLDS: World[]
// progress.ts
sanitizeLevels(raw: unknown): LevelProgress
starsFor(level: Level, run: Run, assisted: boolean): number   // bit 1 pass, 2 no hit, 4 target
isUnlocked(levels: LevelProgress, id: string): boolean
mergeLevel(prev: LevelRecord | undefined, result: LevelResult): LevelRecord
```

## Tasks

- [ ] **1. Baseline.** Log lane, drawn x and row z at each hit in the old game with real key presses. Expected: lane centre and drawn x differ at some hits.
- [ ] **2. Full-screen play.** `useFullStage(active)`, CSS, exit buttons, `viewScale` in the two 2D games. Check: stage rect equals viewport at 1440x900 and 375x812, page does not scroll, quitting restores it.
- [ ] **3. Rules.** Tests first: touching a cone costs one heart; clearing it by any visible gap costs none; graze only inside 0.35 m; jump clears a cone; a 0.25 s step cannot skip a cone; protected time after a hit; steering has momentum and stays on track; gate streak resets on a miss.
- [ ] **4. World 1 data and progress.** Tests first: bot passes every level with all three stars; each level takes 40 to 75 s; perfect scores fall between 1,400 and 3,000; assisted pass gives star 1 only; next level opens on pass; world 2 opens on boss or 10 stars; bad saved data ignored; merge never lowers.
- [ ] **5. Screen.** Scene, HUD, touch, map, results, saving through `recordRun`. Failed tries do not post to the leaderboard.
- [ ] **6. Verify.** Play in the browser at both sizes, repeat the task 1 log, load an old profile, then `npm run verify` once.
