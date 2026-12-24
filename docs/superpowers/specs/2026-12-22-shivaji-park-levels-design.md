# Shivaji Park Slalom: levels and full-screen play

Status: waiting for approval. Items marked **(call)** are proposals, not things the user asked for.

## Why

The arcade games feel small and clumsy, and nothing keeps people playing. The user wants proper levels and games that stay engaging, starting with Shivaji Park Slalom.

What causes it today:

- The play area is 1006x358 in a 1440x900 window and 330x298 on a 375x812 phone.
- A 20-gate run lasts about 8 seconds, and every row is random.
- Hits are checked against the target lane, which changes instantly, while the skater is still sliding there.
- Edge Graze pays for being in the lane next to a cone, with no skill involved.

## Goals

1. All three games fill the screen while playing.
2. Shivaji Park has 20 designed levels in 4 worlds, plus Endless.
3. Steering is smooth, and a hit happens only when the skater visibly touches something.
4. Existing scores, medals, badges and XP survive.

## Not in this round

- Levels or new rules for Routine Remix and Nationals Free Skate. They only get full-screen play.
- A fourth game, accounts, or syncing progress between devices.
- Skater customisation or a shop.

It has failed if levels feel like the same track with different colours, if a child gets stuck with no way forward, or if a hit ever looks unfair.

## Approaches

| Approach | Trade-off |
|---|---|
| **Separate game rules from drawing, keep Three.js and the current skater (chosen)** | More work up front, but levels become data and every level can be tested automatically |
| Add levels inside the current 1,500-line component | Fastest start, but keeps the lane logic behind the clumsy feel and can't be tested without a browser |
| Move to a game engine such as Phaser or Babylon | More built in, but a large download, and the skater would need rebuilding |

The user chose Shivaji Park first over all three games at once. The technical approach is a **(call)**.

## Full-screen play

- Start opens a fixed layer over the whole page, including the site header, sized to the visible screen (`100dvh`, respecting phone notches). Page scrolling is locked.
- It does not use the browser's own full-screen mode, which is unreliable on iPhones. **(call)**
- Score, hearts, progress and pause float over the game. The medal bar and large buttons are hidden during play.
- Escape or P pauses. Leaving a run returns to the level map, or to the start card in the other two games.
- Routine Remix keeps its four pads and Free Skate keeps its four controls, overlaid at the bottom.

## Controls and feel

- **Keyboard:** hold left/right or A/D to carve. Space or up jumps.
- **Touch:** drag anywhere and the skater follows. Flick up, or tap with a second finger, to jump.
- The skater moves freely across the track with speed and momentum. No lanes.
- Hits use the skater's drawn position and the object's real size, slightly forgiving. **(call)**
- Three hearts. A hit costs one, slows the skater briefly and gives a moment of protection. Losing all three ends the run.
- Edge Graze needs a genuinely close pass, and the bonus grows the closer it is.
- One score popup at a time; repeats merge.
- Restart is instant, with no page reload.

## Levels

Each level runs 40 to 75 seconds and gives up to 3 stars:

1. Pass the level.
2. Pass without a hit.
3. Pass and meet the level target below.

To pass, reach the finish line with a heart left. Bosses 2-5 and 3-5 and level 4-4 onwards add a condition, shown in the table.

Passing opens the next level. A new world opens when the previous boss is passed, **or** early once the player has 10, 22 or 35 stars in total. Stars are therefore a shortcut, never a wall. **(call)**

After 3 failed tries on a level, the game offers an easier try: 2 extra hearts, plus more time or slower rivals where they apply. Passing that way opens the next level but earns only the first star. **(call)**

### World 1: Morning Court (learn to carve)

| Level | What is new | Star 3 target |
|---|---|---|
| 1-1 First Stride | Steering, wide gates | Collect 20 stars |
| 1-2 Cone Line | Weaving left and right | 10 gates in a row |
| 1-3 Close Edge | Edge Graze | 5 grazes |
| 1-4 Two Paths | Safe route, or risky route with more stars | Take the risky route 3 times |
| 1-5 Coach's Test (boss) | Weave patterns called out just ahead | Hit every called pattern |

### World 2: Sunset Promenade (learn to jump)

| Level | What is new | Star 3 target |
|---|---|---|
| 2-1 Lift Off | Hurdles | 8 clean jumps |
| 2-2 Ramp Up | Ramps with stars in the air | Collect 15 air stars |
| 2-3 Hop and Weave | Hurdles inside cone lines | 15 gates in a row |
| 2-4 Long Air | Ramp to ramp jumps | 3 linked jumps |
| 2-5 Beat the Sunset (boss) | Time trial, clock gates add seconds. Pass: finish before time runs out | Finish with 10 seconds left |

### World 3: Park Night (learn to read)

| Level | What is new | Star 3 target |
|---|---|---|
| 3-1 Floodlights | Track lit in pools of light | Collect 30 stars |
| 3-2 Rolling Cones | Cones that slide side to side | 6 grazes on moving cones |
| 3-3 Needle | Very tight cone lines | 20 gates in a row |
| 3-4 Shared Track | Slower skaters to pass | Pass 10 skaters |
| 3-5 Night Rival (boss) | One rival on a fixed line. Pass: beat the rival | Win by 2 seconds |

### World 4: Nationals Finals (put it together)

| Level | What is new | Star 3 target |
|---|---|---|
| 4-1 Qualifier | All obstacles, medium speed | 25 gates in a row |
| 4-2 Speed Heat | Boost strips | Hit every boost |
| 4-3 Style Heat | Linking grazes, jumps and gates into combos | One 15-move combo |
| 4-4 Semi-final | Two rivals. Pass: beat at least one | Finish first |
| 4-5 Medal Final (boss) | Three sections: weave, air, race. Pass: finish first | Win by 3 seconds |

Levels are built from short reusable sections in a fixed order, so each plays the same every time and can be learned. Rivals get invented names, never real students. **(call)**

**Endless** stays. It picks from the same sections at rising speed, keeps the Rookie, Club and National choice, and replaces fully random rows. Levels have their own difficulty, so they have no such choice.

## Level map

Opening the game shows the four worlds, each level's stars, and one clear button for the next level. Locked levels say what opens them. The finish screen shows stars earned and missed, then Next level, Retry and Map.

## Scores and saves

- Level progress (stars, best score, best time) is a new field in the saved profile. The storage key stays the same, and profiles without the field start with no level progress.
- "20-Gate Sprint" is replaced by Levels. Its old scores stay on the board under their old name.
- Medal scores stay at 1,500 / 2,800 / 4,200 / 5,600. Points are rebalanced for longer runs: World 1 tops out near silver, and crown needs World 4 or a strong Endless run.
- Leaderboard entries carry the level name, for example "Level 3-2 Rolling Cones". World 1 is sent as Rookie, Worlds 2 and 3 as Club, World 4 as National. No server or database change.
- Existing badges and daily goals keep their IDs and targets. Three badges are added: finish World 1, finish World 4, earn all 60 stars. **(call)**
- "Reset Progress" also clears level progress.

## Performance and access

- Aim for a steady 60 fps on a mid-range phone. Reuse objects instead of creating them during play, and lower shadow and pixel quality if frames drop.
- The reduced-motion setting turns off camera shake, tilt and speed zoom.
- Important signals never rely on colour alone.

## Checking it works

- Before changing steering, record target lane, drawn position and object position at each hit using real key presses. Repeat afterwards.
- Game rules run without a browser. An automatic player must pass every level and reach every star target, proving none is impossible.
- Old saved profiles load with scores, medals, badges and XP unchanged.
- Play in the browser at desktop and phone sizes, including touch, pause, retry and leaving mid-run.
- Run `npm run verify` once at the end.

## Build order

1. Full-screen play for all three games.
2. New steering, hits and scoring.
3. World 1, the level map and saving. **Stop here for the user to play it.**
4. Worlds 2 to 4 and Endless.
5. Badges, guide text, arcade page card and final checks.

## Left to the builder

Exact speeds, track widths, section layouts, colours and sounds, tuned by playing.
