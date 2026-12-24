import {
  RAMP_AIR,
  RAMP_LENGTH,
  rampArc,
  speedAt,
  type Cone,
  type Course,
  type Rival,
} from "./engine.ts";

export type TargetKind =
  | "stars"
  | "gateStreak"
  | "grazes"
  | "routes"
  | "calls"
  | "jumps"
  | "airStars"
  | "links"
  | "timeLeft"
  | "movingGrazes"
  | "passes"
  | "boosts"
  | "combo"
  | "first"
  | "winBy";

export interface Level {
  id: string;
  world: number;
  name: string;
  /** One line on the level card: what is new here. */
  about: string;
  boss?: boolean;
  /** Heading after passing a boss. */
  win?: string;
  /** Starting seconds for a time trial. */
  time?: number;
  rivals?: Rival[];
  /** In a race, the lowest place that still passes. First, unless given. */
  place?: number;
  target: { kind: TargetKind; count: number; text: string };
  speed: [number, number];
  build: (b: Builder) => void;
}

export interface World {
  id: number;
  name: string;
  about: string;
  /** Total stars that open this world early. */
  starsToOpen: number;
}

export const WORLDS: World[] = [
  { id: 1, name: "Morning Court", about: "Learn to carve", starsToOpen: 0 },
  { id: 2, name: "Sunset Promenade", about: "Learn to jump", starsToOpen: 10 },
  { id: 3, name: "Park Night", about: "Learn to read the track", starsToOpen: 22 },
  { id: 4, name: "Nationals Finals", about: "Put it all together", starsToOpen: 35 },
];

const POLE_OFFSET = 1.02;

/** Lays out a new course, or carries on from a point along an endless one. */
export function builder(
  speed: [number, number],
  time = 0,
  from?: { course: Course; z: number; x: number },
) {
  const course: Course = from?.course ?? {
    length: 0,
    speed,
    cones: [],
    stars: [],
    gates: [],
    routes: [],
    calls: [],
    hurdles: [],
    ramps: [],
    clocks: [],
    traffic: [],
    boosts: [],
    rivals: [],
    place: 1,
    time,
    hints: [],
    line: [{ z: 0, x: 0 }],
  };
  let z = from?.z ?? 16;
  let x = from?.x ?? 0;
  const flight = (from ? speedAt(course, z) : (speed[0] + speed[1]) / 2) * RAMP_AIR;
  const airStars: { lip: number; t: number; x: number }[] = [];
  const mark = (nx: number) => {
    x = nx;
    course.line.push({ z, x });
  };
  const cone = (cx: number, cz = z, graze = true, slide?: Cone["slide"]) => {
    if (Math.abs(cx) <= 3.4) course.cones.push({ x: cx, z: cz, graze, slide });
  };

  const b = {
    course,
    at: () => ({ z, x }),
    hint(text: string) {
      course.hints.push({ z: Math.max(0, z - 14), text });
      return b;
    },
    rest(distance: number) {
      z += distance;
      return b;
    },
    /** A trail of stars easing from the current line to a new one. */
    trail(to: number, count: number, step = 2.4) {
      const from = x;
      for (let i = 1; i <= count; i++) {
        const t = i / count;
        const sx = from + (to - from) * t * t * (3 - 2 * t);
        course.stars.push({ x: sx, z });
        mark(sx);
        z += step;
      }
      return b;
    },
    /** Pairs of cones to skate between. */
    gates(centres: number[], step: number, hw = 1.15) {
      for (const gx of centres) {
        z += step;
        cone(gx - hw - 0.3);
        cone(gx + hw + 0.3);
        course.gates.push({ z, x: gx, hw });
        mark(gx);
      }
      return b;
    },
    /** One line of cones, passed on alternating sides. */
    weave(count: number, step: number, centre = 0, first: -1 | 1 = 1, call?: number) {
      let side = first;
      for (let i = 0; i < count; i++) {
        z += step;
        cone(centre);
        const gx = centre + side * POLE_OFFSET;
        course.gates.push({ z, x: gx, hw: 0.86, call });
        mark(gx);
        side = side === 1 ? -1 : 1;
      }
      return b;
    },
    /** A cone with a star tucked close beside it: the star shows how near to pass. */
    shave(cx: number, side: -1 | 1, step: number) {
      z += step;
      cone(cx);
      const sx = cx + side * 0.7;
      course.stars.push({ x: sx, z });
      mark(sx);
      return b;
    },
    /** A cone wall down the middle: open on one side, busy and rich on the other. */
    split(side: -1 | 1, bends: number, bend = 8.5) {
      const start = z;
      const span = (bends + 1) * bend;
      z = start - 4;
      mark(side * 1.6);
      z = start;
      const end = start + span;
      for (let dz = start; dz <= end; dz += 1.7) cone(0, dz, false);
      for (let i = 0; i < bends; i++) {
        z += bend;
        const outer = i % 2 === 0;
        cone(side * (outer ? 2.75 : 1.05));
        const px = side * (outer ? 1.25 : 2.45);
        mark(px);
        course.stars.push({ x: px, z: z - 1.6 }, { x: px, z }, { x: px, z: z + 1.6 });
      }
      course.stars.push({ x: -side * 1.7, z: start + span * 0.35 });
      course.stars.push({ x: -side * 1.7, z: start + span * 0.65 });
      course.routes.push({ z: start, end, side });
      z = end;
      mark(side * 1.6);
      z += 6;
      return b;
    },
    /** A bar to jump, across the whole track unless given a place and width. */
    hurdle(step: number, hx?: number, hw = 1.3) {
      z += step;
      course.hurdles.push({ x: hx ?? 0, z, hw: hx === undefined ? 3.3 : hw });
      mark(hx ?? x);
      return b;
    },
    /** Weave cones with a bar to jump between each pair. */
    hopWeave(cones: number, step: number, centre = 0, first: -1 | 1 = 1) {
      let side = first;
      for (let i = 0; i < cones; i++) {
        b.weave(1, i ? step / 2 : step, centre, side);
        side = side === 1 ? -1 : 1;
        if (i < cones - 1) b.hurdle(step / 2);
      }
      return b;
    },
    /** A ramp, its stars in the air, and optionally a row of cones to fly over. */
    ramp(step: number, rx: number, to = rx, stars = 3, row = false) {
      z += step;
      mark(rx);
      course.ramps.push({ x: rx, z, hw: 1.15 });
      z += RAMP_LENGTH;
      mark(rx);
      for (let i = 0; i < stars; i++) {
        const t = stars === 1 ? 0.4 : 0.16 + (0.5 * i) / (stars - 1);
        const k = t / RAMP_AIR;
        airStars.push({ lip: z, t, x: rx + (to - rx) * k * k * (3 - 2 * k) });
      }
      if (row) for (let cx = -3; cx <= 3; cx += 1) cone(cx, z + flight * 0.5, false);
      z += flight;
      mark(to);
      return b;
    },
    /** Two ramps side by side; the stars are over the one on `side`. */
    twinRamp(step: number, side: -1 | 1, stars = 3, row = false) {
      const at = z + step;
      b.ramp(step, side * 1.7, side * 1.7, stars, row);
      course.ramps.push({ x: -side * 1.7, z: at, hw: 1.15 });
      return b;
    },
    /** A strip that gives a burst of speed. */
    boost(step: number, bx: number) {
      z += step;
      course.boosts.push({ x: bx, z, hw: 0.95 });
      mark(bx);
      z += 3;
      mark(bx);
      return b;
    },
    /** Moves in quick succession build a combo. */
    combos() {
      course.combos = true;
      return b;
    },
    /** Turn the lights down, leaving pools of light this far apart. */
    dark(spacing: number) {
      course.pools = spacing;
      return b;
    },
    /** A sliding cone, met at the end of its swing, with a star beside it. */
    slider(step: number, centre: number, range: number, end: -1 | 1, side: -1 | 1) {
      z += step;
      cone(centre, z, true, { range, phase: (end * Math.PI) / 2 });
      const sx = centre + end * range + side * 0.74;
      course.stars.push({ x: sx, z });
      mark(sx);
      return b;
    },
    /** A gate whose two cones slide together; the lit strip shows where it will be. */
    swing(step: number, centre: number, range: number, end: -1 | 1, hw = 1.15) {
      z += step;
      const gx = centre + end * range;
      const slide = { range, phase: (end * Math.PI) / 2 };
      cone(centre - hw - 0.3, z, true, slide);
      cone(centre + hw + 0.3, z, true, slide);
      course.gates.push({ z, x: gx, hw });
      mark(gx);
      return b;
    },
    /** One line of cones that swing through the middle as they are met. */
    swayWeave(count: number, step: number, first: -1 | 1 = 1) {
      const from = course.cones.length;
      b.weave(count, step, 0, first);
      course.cones.slice(from).forEach((c, i) => {
        c.slide = { range: 0.5, phase: i % 2 ? Math.PI : 0 };
      });
      return b;
    },
    /** Pairs of cones barely wider than the skater. */
    needle(centres: number[], step: number) {
      for (const gx of centres) {
        z += step;
        cone(gx - 0.94, z, false);
        cone(gx + 0.94, z, false);
        course.gates.push({ z, x: gx, hw: 0.64 });
        mark(gx);
      }
      return b;
    },
    /** Catch up with a slower skater at ox and go by at px. */
    other(step: number, ox: number, px: number, sway = 0) {
      z += step;
      course.traffic.push({ x: ox - sway, z, sway, phase: Math.PI / 2 });
      const meet = z;
      z = meet - 3;
      mark(px);
      z = meet + 3;
      mark(px);
      z = meet;
      return b;
    },
    /** A ring that adds time. */
    clock(cx: number, step: number, seconds = 5) {
      z += step;
      course.clocks.push({ x: cx, z, seconds });
      mark(cx);
      return b;
    },
    /** A named pattern, announced ahead; every gate in it must be hit. */
    call(label: string, moves: (id: number) => void) {
      const id = course.calls.length;
      const start = z;
      moves(id);
      course.calls.push({ z: start, end: z + 0.5, label });
      z += 5;
      return b;
    },
    finish() {
      course.length = z + 22;
      course.line.push({ z: course.length, x: 0 });
      b.settle();
    },
    /** Speed depends on the finished length, so flight paths are placed last. */
    settle() {
      for (const { lip, t, x: sx } of airStars) {
        course.stars.push({ x: sx, z: lip + speedAt(course, lip) * t, y: rampArc(t) });
      }
    },
  };
  return b;
}
export type Builder = ReturnType<typeof builder>;

export const LEVELS: Level[] = [
  {
    id: "1-1",
    world: 1,
    name: "First Stride",
    about: "Steer through wide gates",
    target: { kind: "stars", count: 20, text: "Collect 20 stars" },
    speed: [8.5, 10.5],
    build: (b) =>
      b
        .hint("Hold ← → or drag to carve")
        .trail(0, 4)
        .rest(6)
        .trail(1.6, 5)
        .rest(5)
        .trail(-1.6, 6)
        .hint("Skate between the cones")
        .rest(6)
        .gates([-1.2, 0, 1.2], 13, 1.4)
        .rest(8)
        .trail(-1.4, 6)
        .gates([-1.4, 0.4, 1.6], 13, 1.3)
        .rest(8)
        .trail(-0.4, 5)
        .hint("Hitting a cone costs a heart")
        .gates([-1.2, 1.2, -1.2, 1.2], 13, 1.25)
        .rest(7)
        .trail(0, 6)
        .gates([0, -1.5, 0, 1.5], 12, 1.2)
        .rest(8)
        .trail(-1.5, 6)
        .trail(1.5, 7)
        .rest(5)
        .gates([1.2, 0, -1.2], 12, 1.2)
        .rest(8)
        .trail(0, 6)
        .finish(),
  },
  {
    id: "1-2",
    world: 1,
    name: "Cone Line",
    about: "Weave left and right down a line",
    target: { kind: "gateStreak", count: 10, text: "10 gates in a row" },
    speed: [9, 11],
    build: (b) =>
      b
        .hint("Weave: pass each cone on its lit side")
        .weave(4, 13)
        .rest(10)
        .trail(0, 4)
        .rest(4)
        .weave(6, 12, 0, -1)
        .rest(10)
        .trail(1.2, 4)
        .rest(4)
        .weave(5, 11.5, 1.2)
        .rest(12)
        .trail(-1.2, 5)
        .rest(4)
        .weave(6, 11, -1.2, -1)
        .rest(12)
        .trail(0, 5)
        .hint("Last line. Find the rhythm!")
        .weave(12, 10.5)
        .finish(),
  },
  {
    id: "1-3",
    world: 1,
    name: "Close Edge",
    about: "Skim cones for Edge Graze points",
    target: { kind: "grazes", count: 5, text: "5 edge grazes" },
    speed: [9.5, 11.5],
    build: (b) =>
      b
        .hint("Skim a cone without touching it")
        .shave(-0.7, 1, 10)
        .shave(0.7, -1, 15)
        .shave(-0.7, 1, 15)
        .rest(8)
        .trail(1.5, 4)
        .gates([1, -1, 1], 13, 1.05)
        .rest(4)
        .shave(1.6, -1, 13)
        .shave(-1.6, 1, 14)
        .shave(1.6, -1, 14)
        .shave(-1.6, 1, 14)
        .rest(10)
        .trail(0, 5)
        .weave(6, 11.5)
        .rest(8)
        .hint("Closer means more points")
        .shave(0, 1, 12)
        .shave(0, -1, 12)
        .shave(0, 1, 12)
        .rest(10)
        .gates([-1.2, 1.2, -1.2, 1.2], 12.5, 1)
        .rest(8)
        .trail(0, 5)
        .shave(0.8, -1, 12)
        .shave(-0.8, 1, 12)
        .shave(0.8, -1, 12)
        .rest(6)
        .weave(6, 11, 0, -1)
        .finish(),
  },
  {
    id: "1-4",
    world: 1,
    name: "Two Paths",
    about: "Easy side, or busy side with more stars",
    target: { kind: "routes", count: 3, text: "Take the busy side 3 times" },
    speed: [10, 12],
    build: (b) =>
      b
        .trail(0, 4)
        .hint("Pick a side: easy, or more stars")
        .rest(12)
        .split(1, 3)
        .rest(6)
        .gates([0.4, -1.2, 0.4], 12.5, 1.1)
        .rest(16)
        .split(-1, 3)
        .rest(8)
        .weave(6, 11.5)
        .rest(18)
        .split(1, 4)
        .rest(6)
        .gates([1, -1, 1, -1], 12.5, 1.05)
        .rest(18)
        .split(-1, 4)
        .rest(8)
        .trail(0, 5)
        .weave(8, 11, 0, -1)
        .finish(),
  },
  {
    id: "1-5",
    world: 1,
    name: "Coach's Test",
    about: "Skate each pattern as it is called",
    boss: true,
    win: "Test passed!",
    target: { kind: "calls", count: 6, text: "Hit every called pattern" },
    speed: [10.5, 13],
    build: (b) =>
      b
        .hint("Coach calls a pattern. Hit every gate!")
        .rest(8)
        .call("Fish ← →", (id) => b.weave(4, 13, 0, 1, id))
        .rest(10)
        .trail(0, 4)
        .rest(6)
        .call("Snake", (id) => b.weave(6, 11.5, 0, -1, id))
        .rest(12)
        .shave(0.9, -1, 12)
        .shave(-0.9, 1, 13)
        .rest(12)
        .call("Side line", (id) => b.weave(5, 12, 1.3, -1, id))
        .rest(18)
        .call("Cross over", (id) => {
          b.weave(2, 12, -1.4, -1, id);
          b.rest(7);
          b.weave(2, 12, 1.4, 1, id);
        })
        .rest(12)
        .trail(0, 5)
        .rest(6)
        .call("Fast snake", (id) => b.weave(8, 11, 0, 1, id))
        .rest(12)
        .shave(-0.9, 1, 12)
        .shave(0.9, -1, 13)
        .rest(12)
        .hint("Final pattern. Hold your nerve!")
        .call("Grand finale", (id) => {
          b.weave(4, 11.5, 0, 1, id);
          b.rest(6);
          b.weave(6, 11, 0, 1, id);
        })
        .finish(),
  },
  {
    id: "2-1",
    world: 2,
    name: "Lift Off",
    about: "Jump the low bars",
    target: { kind: "jumps", count: 8, text: "8 clean jumps" },
    speed: [9.5, 11.5],
    build: (b) =>
      b
        .trail(0, 5)
        .rest(12)
        .hint("Space, or flick up, to jump")
        .hurdle(10)
        .hurdle(22)
        .hurdle(20)
        .rest(10)
        .trail(1.4, 5)
        .gates([1.2, -1.2], 13, 1.2)
        .rest(4)
        .hurdle(14)
        .rest(9)
        .trail(0, 5)
        .hint("Short bars: jump them or go around")
        .hurdle(13, 1.4)
        .hurdle(17, -1.4)
        .hurdle(17, 1.4)
        .rest(10)
        .gates([0, -1.3, 1.3], 13, 1.15)
        .hurdle(15)
        .rest(9)
        .trail(-1.2, 5)
        .hint("Two bars, one big jump")
        .hurdle(14)
        .hurdle(2.4)
        .rest(12)
        .trail(1, 5)
        .hurdle(13)
        .gates([1.2, -1.2], 13, 1.15)
        .hurdle(14)
        .hurdle(2.4)
        .rest(12)
        .trail(0, 6)
        .hurdle(13)
        .hurdle(15)
        .hurdle(15)
        .finish(),
  },
  {
    id: "2-2",
    world: 2,
    name: "Ramp Up",
    about: "Ride ramps to stars in the air",
    target: { kind: "airStars", count: 15, text: "Collect 15 air stars" },
    speed: [10, 12],
    build: (b) =>
      b
        .trail(0, 5)
        .hint("Ramps launch you. Just steer onto one")
        .ramp(14, 0)
        .rest(8)
        .trail(1.2, 4)
        .ramp(10, 1.4)
        .gates([1.2, -1], 13, 1.15)
        .ramp(13, -1.4)
        .rest(8)
        .hint("Fly over the cone wall")
        .ramp(14, 0, 0, 3, true)
        .rest(8)
        .trail(1.6, 5)
        .hint("Steer in the air to follow the stars")
        .ramp(11, 1.4, -0.4, 4)
        .rest(6)
        .hurdle(13)
        .ramp(16, -1.4, 0.4, 4)
        .rest(8)
        .weave(4, 12)
        .rest(6)
        .ramp(13, 1.5, 0, 4, true)
        .rest(8)
        .trail(-1.4, 5)
        .ramp(11, -1.5, 0.3, 4)
        .gates([1, -1], 14, 1.1)
        .hurdle(14)
        .ramp(16, 0, 0, 5, true)
        .finish(),
  },
  {
    id: "2-3",
    world: 2,
    name: "Hop and Weave",
    about: "Jump bars in the middle of a cone line",
    target: { kind: "gateStreak", count: 15, text: "15 gates in a row" },
    speed: [9.5, 11.5],
    build: (b) =>
      b
        .trail(0, 4)
        .rest(4)
        .weave(4, 12.5)
        .hint("Cone, jump, cone, jump")
        .hopWeave(4, 19, 0, 1)
        .rest(12)
        .trail(1.2, 5)
        .rest(4)
        .weave(4, 12, 1.2, -1)
        .hurdle(11)
        .weave(4, 11.5, 0, -1)
        .rest(12)
        .trail(-1.2, 5)
        .hopWeave(5, 18, -1, 1)
        .rest(12)
        .trail(0, 5)
        .hint("Longest line yet. Stay light!")
        .hopWeave(5, 17.5, 0, -1)
        .weave(6, 11.5, 0, 1)
        .finish(),
  },
  {
    id: "2-4",
    world: 2,
    name: "Long Air",
    about: "Land one ramp and roll into the next",
    target: { kind: "links", count: 3, text: "3 linked jumps" },
    speed: [10.5, 12.5],
    build: (b) =>
      b
        .trail(0, 5)
        .hint("Land, then roll straight onto the next ramp")
        .ramp(14, 0, 0, 2)
        .ramp(4.5, 0, 0, 2)
        .rest(10)
        .gates([1.2, -1.2], 13.5, 1.15)
        .rest(4)
        .ramp(13, -1.4, 0, 3)
        .ramp(4.5, 0.6, 1, 3)
        .rest(10)
        .trail(1, 4)
        .hurdle(13)
        .hurdle(16)
        .rest(6)
        .hint("Three in a row!")
        .ramp(13, 1.3, 0, 2, true)
        .ramp(4.5, -0.4, -1, 2, true)
        .ramp(4.5, -1.3, 0, 3, true)
        .rest(12)
        .trail(0, 5)
        .weave(6, 12)
        .rest(8)
        .ramp(13, -1.3, 0, 2, true)
        .ramp(4.5, 0.4, 1.2, 2, true)
        .rest(8)
        .hurdle(14)
        .rest(8)
        .ramp(13, 1.3, 0, 3, true)
        .ramp(4.5, -0.6, -1, 3, true)
        .ramp(4.5, -0.8, 0, 3, true)
        .finish(),
  },
  {
    id: "2-5",
    world: 2,
    name: "Beat the Sunset",
    about: "Reach the finish before time runs out",
    boss: true,
    win: "You beat the sunset!",
    time: 30,
    target: { kind: "timeLeft", count: 10, text: "Finish with 10 seconds left" },
    speed: [11, 13.5],
    build: (b) =>
      b
        .trail(0, 4)
        .hint("Skate through clocks for more time")
        .clock(0, 14)
        .hurdle(16)
        .clock(1.6, 13)
        .rest(4)
        .weave(4, 13, 0, -1)
        .clock(-1.8, 13)
        .hint("A crash costs 2 seconds")
        .ramp(14, -1.2, 0, 3, true)
        .clock(1.4, 11)
        .gates([-1, 1], 13.5, 1.1)
        .hurdle(14)
        .clock(-2.2, 12)
        .rest(4)
        .hurdle(14)
        .hurdle(2.4)
        .rest(6)
        .weave(5, 12.5)
        .clock(-1.4, 14)
        .ramp(14, 0, 1, 3, true)
        .ramp(5, 1, 0, 3, true)
        .clock(2.2, 14)
        .rest(4)
        .hopWeave(4, 19.5, 0, -1)
        .clock(-2, 14)
        .gates([1.1, -1.1, 1.1], 14, 1.05)
        .hurdle(14)
        .clock(2.2, 13)
        .hint("The sun is nearly down. Go!")
        .weave(5, 12.5)
        .hurdle(13)
        .ramp(17, 0, 0, 4, true)
        .finish(),
  },
  {
    id: "3-1",
    world: 3,
    name: "Floodlights",
    about: "Plan ahead from one pool of light to the next",
    target: { kind: "stars", count: 30, text: "Collect 30 stars" },
    speed: [10, 12],
    build: (b) =>
      b
        .dark(26)
        .trail(0, 5)
        .hint("Look ahead to the next pool of light")
        .rest(6)
        .gates([1.2, -1.2], 13, 1.2)
        .rest(5)
        .trail(1.4, 6)
        .weave(4, 12.5)
        .rest(5)
        .trail(-1.6, 6)
        .hurdle(14)
        .rest(6)
        .gates([-1, 1, -1], 12.5, 1.1)
        .rest(5)
        .trail(1.6, 6)
        .trail(-0.4, 5)
        .shave(-0.9, 1, 12)
        .shave(0.9, -1, 13)
        .rest(5)
        .weave(5, 12, 0, -1)
        .hurdle(13)
        .rest(8)
        .trail(-1.5, 6)
        .hint("Trust the stars in the dark")
        .trail(1.5, 7)
        .gates([1.3, -0.6, 1.3], 12.5, 1.1)
        .rest(5)
        .trail(0, 6)
        .weave(4, 12)
        .finish(),
  },
  {
    id: "3-2",
    world: 3,
    name: "Rolling Cones",
    about: "Cones that slide from side to side",
    target: { kind: "movingGrazes", count: 6, text: "6 grazes on moving cones" },
    speed: [10, 12],
    build: (b) =>
      b
        .trail(0, 5)
        .hint("These cones slide along their rails")
        .slider(14, 0, 1.3, 1, -1)
        .slider(17, 0, 1.3, -1, 1)
        .slider(17, 0, 1.3, 1, -1)
        .rest(8)
        .trail(0, 4)
        .hint("Aim for the lit strip, not the cones")
        .swing(16, 0, 1.2, 1)
        .swing(16, 0, 1.2, -1)
        .swing(16, 0, 1.2, 1)
        .rest(8)
        .weave(4, 12, 0, -1)
        .rest(6)
        .slider(15, 0.8, 1.1, 1, -1)
        .slider(16, -0.8, 1.1, -1, 1)
        .hurdle(15)
        .rest(6)
        .swayWeave(6, 12.5)
        .rest(8)
        .trail(0, 5)
        .swing(15, 0, 1.4, -1, 1.05)
        .slider(16, 0, 1.3, 1, -1)
        .swing(16, 0, 1.4, 1, 1.05)
        .slider(16, 0, 1.3, -1, 1)
        .rest(8)
        .hurdle(13)
        .slider(16, 0.6, 1.2, 1, -1)
        .slider(15, -0.6, 1.2, -1, 1)
        .swayWeave(4, 12, -1)
        .finish(),
  },
  {
    id: "3-3",
    world: 3,
    name: "Needle",
    about: "Gates barely wider than you",
    target: { kind: "gateStreak", count: 20, text: "20 gates in a row" },
    speed: [9.5, 11.5],
    build: (b) =>
      b
        .trail(0, 4)
        .hint("Tight gates. Small, early moves")
        .rest(4)
        .needle([0, 0.6, 0, -0.6, 0], 12)
        .rest(10)
        .trail(1.4, 5)
        .needle([1.4, 1, 0.5, 0, -0.5], 8)
        .rest(12)
        .trail(0, 4)
        .weave(4, 11.5)
        .needle([0, 1, 0, -1], 12.5)
        .rest(12)
        .trail(-1.4, 5)
        .hint("Ease through the tunnel")
        .needle([-1.4, -1.1, -0.7, -0.2, 0.3, 0.7, 1, 1.2], 6.5)
        .rest(12)
        .trail(0, 4)
        .hurdle(12)
        .needle([0, 0.8, -0.2, -1.2, -0.2, 0.8], 12)
        .rest(12)
        .trail(1.2, 5)
        .needle([1.2, 0.8, 0.3, -0.3, -0.8, -1.2, -0.8, -0.3], 6.5)
        .weave(6, 11.5, 0, 1)
        .finish(),
  },
  {
    id: "3-4",
    world: 3,
    name: "Shared Track",
    about: "Pass slower skaters safely",
    target: { kind: "passes", count: 10, text: "Pass 10 skaters" },
    speed: [10.5, 12.5],
    build: (b) =>
      b
        .trail(0, 5)
        .hint("Pick a side early and pass wide")
        .rest(14)
        .other(16, 1.2, -0.8)
        .other(19, -1.2, 0.8)
        .other(19, 0, 1.7)
        .rest(5)
        .weave(4, 12, 0, -1)
        .rest(6)
        .trail(1.6, 5)
        .trail(0, 5)
        .hint("Some drift across. Watch which way they lean")
        .rest(8)
        .other(17, 1.6, -0.4, 1.2)
        .other(20, -1.6, 0.4, -1.2)
        .other(20, 1.4, -0.6, 1.4)
        .rest(5)
        .gates([1.2, -1.2, 1.2], 13, 1.15)
        .rest(6)
        .trail(-1.4, 5)
        .trail(0, 5)
        .rest(8)
        .other(17, -1.9, 0)
        .other(3.5, 1.9, 0)
        .other(21, 0.9, -1)
        .other(18, -0.9, 1)
        .rest(5)
        .hurdle(14)
        .rest(6)
        .trail(1.4, 5)
        .trail(0, 5)
        .rest(10)
        .hint("Thread the gap!")
        .other(16, -1.8, 0)
        .other(3.5, 1.8, 0)
        .other(20, -1.5, 0.5, -1.2)
        .other(19, 1.5, -0.5, 1.2)
        .finish(),
  },
  {
    id: "3-5",
    world: 3,
    name: "Night Rival",
    about: "Gates in a row make you faster. Beat Comet!",
    boss: true,
    win: "You beat Comet!",
    rivals: [{ name: "Comet", pace: 1.035, wide: 1 }],
    target: { kind: "winBy", count: 2, text: "Win by 2 seconds" },
    speed: [11, 13],
    build: (b) =>
      b
        .hint("Every gate in a row makes you faster")
        .rest(6)
        .weave(6, 13)
        .hurdle(14)
        .rest(4)
        .weave(4, 12.5, 0, -1)
        .rest(4)
        .trail(0, 4)
        .hopWeave(4, 20, 0, 1)
        .rest(4)
        .swayWeave(6, 13, -1)
        .hint("Miss a gate and you lose your speed")
        .hurdle(14)
        .hurdle(2.4)
        .rest(5)
        .weave(8, 12.5)
        .rest(4)
        .trail(0, 4)
        .hopWeave(5, 20, 0, -1)
        .rest(4)
        .hint("Last stretch. Go!")
        .swayWeave(4, 13, 1)
        .hurdle(13)
        .weave(8, 12.5, 0, -1)
        .finish(),
  },
  {
    id: "4-1",
    world: 4,
    name: "Qualifier",
    about: "Everything you have learned, in one run",
    target: { kind: "gateStreak", count: 25, text: "25 gates in a row" },
    speed: [11, 12.5],
    build: (b) =>
      b
        .trail(0, 5)
        .hint("Everything you know, one run")
        .weave(4, 12.5)
        .hurdle(14)
        .rest(4)
        .gates([1.2, -1.2, 1.2], 13, 1.15)
        .ramp(15, 0, 0, 3, true)
        .rest(6)
        .swing(16, 0, 1.2, 1)
        .swing(16, 0, 1.2, -1)
        .rest(5)
        .trail(1.4, 5)
        .hopWeave(3, 21, 0, -1)
        .rest(12)
        .hint("Slower skaters ahead")
        .other(18, 1.3, -0.8)
        .other(20, -1.3, 0.8)
        .rest(6)
        .needle([0.6, 0, -0.6, 0], 12)
        .rest(5)
        .shave(-0.9, 1, 13)
        .shave(0.9, -1, 13)
        .hurdle(13)
        .swayWeave(5, 12.5)
        .rest(4)
        .ramp(15, -1.2, 1.2)
        .rest(6)
        .needle([1.2, 0.6, 0, -0.6, 0], 9)
        .weave(6, 12.5)
        .finish(),
  },
  {
    id: "4-2",
    world: 4,
    name: "Speed Heat",
    about: "Boost strips. Hold your line at full speed",
    target: { kind: "boosts", count: 12, text: "Hit all 12 boosts" },
    speed: [12, 14],
    build: (b) =>
      b
        .trail(0, 4)
        .hint("Skate over the arrows for a burst of speed")
        .boost(12, 0)
        .rest(6)
        .gates([1.1, -1.1], 17, 1.2)
        .boost(16, 1.6)
        .boost(20, -1.6)
        .rest(5)
        .weave(4, 15)
        .hurdle(16)
        .boost(16, 0)
        .rest(6)
        .gates([-1.2, 1.2], 17, 1.15)
        .hint("The next boost is tucked beside a cone")
        .shave(0.9, 1, 16)
        .boost(12, 1.9)
        .boost(20, -1.9)
        .rest(6)
        .hopWeave(3, 26, 0, 1)
        .rest(5)
        .trail(-1.4, 4)
        .boost(12, -1.4)
        .hurdle(18)
        .boost(14, 1.4)
        .rest(5)
        .weave(5, 15, 0, -1)
        .rest(6)
        .hint("Three in a row!")
        .boost(14, 1.8)
        .boost(18, 0)
        .boost(18, -1.8)
        .rest(5)
        .gates([0, 1.1], 17, 1.15)
        .boost(16, 0)
        .weave(4, 15.5)
        .finish(),
  },
  {
    id: "4-3",
    world: 4,
    name: "Style Heat",
    about: "Link gates, grazes and jumps into one combo",
    target: { kind: "combo", count: 15, text: "One 15-move combo" },
    speed: [11.5, 13],
    build: (b) =>
      b
        .combos()
        .trail(0, 4)
        .hint("Keep moves coming before the combo bar runs out")
        .weave(3, 12.5)
        .shave(-0.9, 1, 13)
        .hurdle(13)
        .weave(2, 12.5)
        .rest(24)
        .trail(0, 5)
        .hint("Skim cones and jump bars to keep it going")
        .weave(3, 12.5, 0, -1)
        .shave(0.9, -1, 13)
        .shave(-0.9, 1, 14)
        .hurdle(13)
        .hopWeave(3, 21, 0, -1)
        .shave(0.9, -1, 14)
        .ramp(14, 0, 0, 3)
        .gates([1.1, -1.1], 13.5, 1.15)
        .hurdle(13)
        .weave(3, 12.5)
        .rest(24)
        .trail(0, 5)
        .hint("Last chance. Make it one long combo")
        .gates([1.1, -1.1], 13, 1.1)
        .shave(-0.9, 1, 14)
        .hurdle(13)
        .hurdle(12)
        .shave(0.9, -1, 14)
        .swayWeave(3, 13)
        .ramp(15, 0, 0, 3, true)
        .shave(-0.9, 1, 14)
        .hopWeave(3, 21, 0, 1)
        .hurdle(13)
        .weave(3, 12.5, 0, -1)
        .finish(),
  },
  {
    id: "4-4",
    world: 4,
    name: "Semi-final",
    about: "Two rivals. Beat at least one to go through",
    win: "You are in the final!",
    rivals: [
      { name: "Comet", pace: 1.03, wide: 1 },
      { name: "Blaze", pace: 1.07, wide: 1.75 },
    ],
    place: 2,
    target: { kind: "first", count: 1, text: "Finish first" },
    speed: [11.5, 13.5],
    build: (b) =>
      b
        .combos()
        .hint("Beat one rival to reach the final")
        .rest(6)
        .weave(6, 13)
        .hurdle(14)
        .rest(4)
        .swayWeave(4, 13, -1)
        .boost(16, 0)
        .rest(5)
        .hopWeave(4, 22, 0, 1)
        .rest(4)
        .twinRamp(16, 1)
        .rest(7)
        .weave(6, 13, 0, -1)
        .hint("Gates in a row keep your speed up")
        .hurdle(14)
        .hurdle(3)
        .rest(5)
        .weave(6, 13)
        .boost(16, 0)
        .rest(5)
        .swayWeave(6, 13.5, -1)
        .hurdle(14)
        .rest(4)
        .hint("Last stretch. Go!")
        .weave(8, 13)
        .finish(),
  },
  {
    id: "4-5",
    world: 4,
    name: "Medal Final",
    about: "Weave, air, race. Finish first for the title",
    boss: true,
    win: "National champion!",
    rivals: [
      { name: "Blaze", pace: 1.04, wide: 1.75 },
      { name: "Nova", pace: 1.058, wide: 1 },
    ],
    target: { kind: "winBy", count: 3, text: "Win by 3 seconds" },
    speed: [12, 14],
    build: (b) =>
      b
        .combos()
        .hint("Part 1: Weave")
        .rest(6)
        .weave(6, 13)
        .swayWeave(6, 13)
        .hopWeave(4, 22, 0, 1)
        .rest(4)
        .weave(6, 13, 0, -1)
        .rest(8)
        .hint("Part 2: Air")
        .twinRamp(16, 1, 3, true)
        .twinRamp(9, -1, 3, true)
        .rest(6)
        .hurdle(14)
        .hurdle(13)
        .hurdle(3)
        .rest(6)
        .weave(3, 13)
        .twinRamp(16, -1)
        .twinRamp(9, 1)
        .rest(8)
        .hint("Part 3: Race")
        .boost(14, 0)
        .rest(5)
        .weave(8, 14)
        .boost(16, 0)
        .rest(5)
        .swayWeave(6, 14, -1)
        .hurdle(15)
        .boost(14, 0)
        .hint("Everything you have. Go!")
        .rest(5)
        .weave(8, 14, 0, -1)
        .finish(),
  },
];

export function getLevel(id: string): Level | undefined {
  return LEVELS.find((level) => level.id === id);
}

export function buildCourse(level: Level): Course {
  const b = builder(level.speed, level.time);
  level.build(b);
  b.course.rivals = level.rivals ?? [];
  b.course.place = level.place ?? 1;
  return b.course;
}
