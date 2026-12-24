/**
 * Endless: the same pieces the levels are built from, picked at random and laid
 * out a stage at a time. Gaps are in seconds, so they stretch as speed rises,
 * and tighten a little each stage so that a run keeps getting harder.
 */
import { createRun, growRun, speedAt, type Run } from "./engine.ts";
import { builder, type Builder } from "./levels.ts";

export type EndlessDifficulty = "rookie" | "club" | "national";

interface Setup {
  /** Speed at the start, and after the first stretch. */
  speed: [number, number];
  hearts: number;
  bonus: number;
  /** How far up the section list the first stage starts. */
  tier: number;
  /** The world it is drawn in. */
  world: number;
}
export const ENDLESS: Record<EndlessDifficulty, Setup> = {
  rookie: { speed: [9, 13.5], hearts: 3, bonus: 1, tier: 0, world: 1 },
  club: { speed: [11, 15.5], hearts: 3, bonus: 1.2, tier: 1, world: 2 },
  national: { speed: [13, 17.5], hearts: 2, bonus: 1.45, tier: 2, world: 4 },
};
/** Metres of quick speeding up before it slows to a creep. */
const RISE = 2600;
/** Track laid ahead of the skater, further than anything can be seen. */
const AHEAD = 140;
const SECTIONS_PER_STAGE = 4;
/** After this stage hearts stop coming back, so every run ends sometime. */
export const HEARTS_UNTIL = 10;
/** Gaps shrink by this much a stage, down to the tightest that can be skated. */
const TIGHTEN = 0.02;
const TIGHTEST = 0.7;
/** The most of any one item between the skater and the end of the track. */
export const ENDLESS_ROOM = 200;

interface Section {
  name: string;
  /** The first tier it appears in. */
  from: number;
  /** v is metres covered in one second here, less once gaps tighten. */
  build: (b: Builder, v: number, side: -1 | 1) => void;
}

export const SECTIONS: Section[] = [
  {
    name: "gates",
    from: 0,
    build: (b, v, s) => b.gates([1.2 * s, -1.2 * s, 1.2 * s, 0], 1.15 * v, 1.2),
  },
  { name: "weave", from: 0, build: (b, v, s) => b.weave(6, 1.05 * v, 0, s) },
  {
    name: "skims",
    from: 0,
    build: (b, v, s) =>
      b
        .shave(-0.8 * s, s, 1.1 * v)
        .shave(0.8 * s, s === 1 ? -1 : 1, 1.15 * v)
        .shave(-0.8 * s, s, 1.15 * v),
  },
  {
    name: "bars",
    from: 0,
    build: (b, v, s) =>
      b.hurdle(1.2 * v).weave(2, 1.1 * v, 0, s).hurdle(1.15 * v).hurdle(1.15 * v),
  },
  { name: "hops", from: 1, build: (b, v, s) => b.hopWeave(4, 1.75 * v, 0, s) },
  { name: "split", from: 1, build: (b, v, s) => b.rest(0.9 * v).split(s, 3, 0.75 * v) },
  {
    name: "ramp",
    from: 1,
    build: (b, v, s) => b.ramp(1.3 * v, 1.2 * s, -1.2 * s).rest(0.4 * v).weave(3, 1.1 * v, 0, s),
  },
  {
    name: "boosts",
    from: 1,
    build: (b, v, s) =>
      b
        .boost(1.1 * v, 1.5 * s)
        .boost(1.6 * v, -1.5 * s)
        .rest(0.5 * v)
        .gates([1.1 * s, -1.1 * s], 1.45 * v, 1.2),
  },
  {
    name: "swings",
    from: 2,
    build: (b, v, s) =>
      b.swing(1.35 * v, 0, 1.2, s).swing(1.35 * v, 0, 1.2, s === 1 ? -1 : 1).swing(1.35 * v, 0, 1.2, s),
  },
  {
    name: "needles",
    from: 2,
    build: (b, v, s) => b.needle([0.6 * s, 0, -0.6 * s, 0], 0.95 * v),
  },
  {
    name: "others",
    from: 2,
    build: (b, v, s) =>
      b
        // Room for slower skaters to come into view clear of the last section.
        .trail(0, 6)
        .rest(1.4 * v)
        .other(1.5 * v, 1.3 * s, -0.8 * s)
        .other(1.65 * v, -1.3 * s, 0.8 * s)
        .other(1.65 * v, 0, 1.7 * s),
  },
  { name: "sways", from: 3, build: (b, v, s) => b.swayWeave(6, 1.08 * v, s) },
  {
    name: "double bars",
    from: 3,
    build: (b, v, s) =>
      b.hurdle(1.2 * v).hurdle(2.4).rest(0.5 * v).weave(3, 1.08 * v, 0, s).hurdle(1.15 * v).hurdle(2.4),
  },
  {
    name: "flyover",
    from: 3,
    build: (b, v, s) => b.ramp(1.3 * v, 0, 0, 3, true).rest(0.5 * v).hopWeave(3, 1.75 * v, 0, s),
  },
  {
    name: "thread",
    from: 4,
    build: (b, v, s) =>
      b
        .trail(0, 6)
        .rest(1.4 * v)
        .other(1.5 * v, 1.8 * s, 0)
        .other(3.5, -1.8 * s, 0)
        .other(1.7 * v, 1.5 * s, -0.5 * s, 1.2 * s),
  },
  {
    name: "twin ramps",
    from: 4,
    build: (b, v, s) =>
      b.twinRamp(1.3 * v, s, 3, true).twinRamp(0.75 * v, s === 1 ? -1 : 1, 3, true).rest(0.4 * v),
  },
];

/** A small seeded random source, so a run can be replayed in tests. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Endless {
  run: Run;
  /** Lays the next stage when it is nearly in sight. True if anything was added. */
  extend: () => boolean;
}

export function createEndless(difficulty: EndlessDifficulty, seed: number): Endless {
  const setup = ENDLESS[difficulty];
  const random = seeded(seed);
  const { course } = builder(setup.speed);
  course.length = Infinity;
  course.rise = RISE;
  course.bonus = setup.bonus;
  course.heartsUntil = HEARTS_UNTIL;
  const stages: number[] = (course.stages = []);
  let end = { z: 16, x: 0 };
  let recent: Section[] = [];

  const addStage = () => {
    const tier = setup.tier + stages.length;
    for (let i = 0; i < SECTIONS_PER_STAGE; i++) {
      const open = SECTIONS.filter((s) => s.from <= tier && !recent.includes(s));
      const section = open[Math.floor(random() * open.length)];
      recent = [section, ...recent].slice(0, 2);
      const b = builder(setup.speed, 0, { course, ...end });
      const v = speedAt(course, end.z) * Math.max(TIGHTEST, 1 - TIGHTEN * stages.length);
      b.trail(0, 4).rest(0.3 * v);
      section.build(b, v, random() < 0.5 ? 1 : -1);
      b.rest(0.6 * v).settle();
      end = b.at();
    }
    end.z += 6;
    stages.push(end.z);
    end.z += 10;
  };

  addStage();
  const run = createRun(course, { hearts: setup.hearts });
  return {
    run,
    extend() {
      if (end.z > run.z + AHEAD) return false;
      addStage();
      growRun(run);
      return true;
    },
  };
}

