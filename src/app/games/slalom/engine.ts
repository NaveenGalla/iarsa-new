/**
 * Slalom rules. No browser or Three.js imports: the scene draws a Run, and
 * tests play one in Node. Distances are metres; +x is the skater's right.
 */

export interface Cone {
  x: number;
  z: number;
  /** Divider cones only mark a route, so they never pay a graze. */
  graze: boolean;
  /** Slides from side to side: how far, and where in the swing it is met. */
  slide?: { range: number; phase: number };
}
/** A slower skater, caught up with at z. */
export interface Traffic {
  x: number;
  z: number;
  sway: number;
  phase: number;
}
export interface StarItem {
  x: number;
  z: number;
  /** Height for stars that can only be reached in the air. */
  y?: number;
}
/** A low bar to jump. */
export interface Hurdle {
  x: number;
  z: number;
  hw: number;
}
/** Rises over RAMP_LENGTH from z, then throws the skater off its lip. */
export interface Ramp {
  x: number;
  z: number;
  hw: number;
}
/** A ring that adds seconds in a time trial. */
export interface Clock {
  x: number;
  z: number;
  seconds: number;
}
/** A strip on the floor that gives a burst of speed. */
export interface Boost {
  x: number;
  z: number;
  hw: number;
}
export interface Rival {
  name: string;
  /** Multiple of the course speed. */
  pace: number;
  /** How wide they skate on the far side of the ideal line: 1 mirrors it. */
  wide: number;
}
export interface Gate {
  z: number;
  x: number;
  /** Half the width that counts as going through. */
  hw: number;
  call?: number;
}
export interface Route {
  z: number;
  end: number;
  side: -1 | 1;
}
export interface Call {
  z: number;
  end: number;
  label: string;
}
export interface Hint {
  z: number;
  text: string;
}
export interface Course {
  length: number;
  /** Speed at the start and at the finish. */
  speed: [number, number];
  /** Metres taken to reach the second speed; an endless run then keeps gaining, slowly. */
  rise?: number;
  /** Where each stage of an endless run ends. */
  stages?: number[];
  /** The last stage that gives back a heart when finished without a hit. */
  heartsUntil?: number;
  /** Multiplies every point scored. */
  bonus?: number;
  cones: Cone[];
  stars: StarItem[];
  gates: Gate[];
  routes: Route[];
  calls: Call[];
  hurdles: Hurdle[];
  ramps: Ramp[];
  clocks: Clock[];
  traffic: Traffic[];
  /** Metres between pools of light on a dark track. */
  pools?: number;
  boosts: Boost[];
  rivals: Rival[];
  /** In a race, the lowest place that still passes. */
  place: number;
  /** Moves made in quick succession build a combo worth extra points. */
  combos?: boolean;
  /** Seconds on the clock at the start, or 0 for no time limit. */
  time: number;
  hints: Hint[];
  /** A line through the level that earns everything. */
  line: { z: number; x: number }[];
}

export interface RunInput {
  steer: number;
  /** Where a dragging finger wants the skater, or null for keys. */
  targetX: number | null;
  jump: boolean;
}

export type EventType =
  | "star"
  | "graze"
  | "hit"
  | "trip"
  | "clear"
  | "launch"
  | "link"
  | "clock"
  | "bump"
  | "pass"
  | "boost"
  | "stage"
  | "heart"
  | "gate"
  | "miss"
  | "jump"
  | "land"
  | "call"
  | "route"
  | "passed"
  | "failed";
export interface GameEvent {
  type: EventType;
  points: number;
  index: number;
}

export interface Run {
  course: Course;
  status: "run" | "passed" | "failed";
  time: number;
  x: number;
  vx: number;
  y: number;
  vy: number;
  air: boolean;
  /** The ramp being ridden, or -1. */
  ramp: number;
  /** This flight began on a ramp. */
  launched: boolean;
  /** Seconds left to reach another ramp and link the jumps. */
  linkTime: number;
  z: number;
  speed: number;
  /** Seconds left in a time trial. */
  clock: number;
  hearts: number;
  maxHearts: number;
  hits: number;
  /** Stages finished in an endless run, and hits taken in the current one. */
  stage: number;
  stageHits: number;
  /** Seconds of protection left after a hit. */
  safe: number;
  /** 1 right after a hit, back to 0 as speed recovers. */
  slow: number;
  jumpQueued: number;
  score: number;
  stars: number;
  grazes: number;
  gates: number;
  gateStreak: number;
  bestGateStreak: number;
  routes: number;
  calls: number;
  /** Hurdles jumped cleanly. */
  jumps: number;
  airStars: number;
  links: number;
  movingGrazes: number;
  passes: number;
  boosts: number;
  /** Extra speed from a boost strip, and seconds until it fades. */
  boost: number;
  boostTime: number;
  combo: number;
  /** Seconds left to make another move. */
  comboTime: number;
  bestCombo: number;
  /** Extra speed from gates in a row, in races only. */
  flow: number;
  /** Multiplies every rival's pace. */
  rivalPace: number;
  rivalZ: number[];
  /** Seconds ahead of the leading rival. */
  lead: number;
  /** Place in the race right now. */
  place: number;
  coneGap: Float32Array;
  coneDone: Uint8Array;
  starDone: Uint8Array;
  gateDone: Uint8Array;
  routeDone: Uint8Array;
  callDone: Uint8Array;
  hurdleDone: Uint8Array;
  clockDone: Uint8Array;
  trafficDone: Uint8Array;
  boostDone: Uint8Array;
}

export const TRACK_HALF = 3.4;
const EDGE = 3.1;
// Both a little smaller than they look, so a hit is never in doubt.
const CONE_RADIUS = 0.28;
const SKATER_RADIUS = 0.26;
const GRAZE_GAP = 0.35;
// The skater tucks their feet up in the air, so these sit below the drawn tops:
// anything that looks like a clean jump is one.
const CONE_CLEARANCE = 0.55;
const MAX_STEP = 1 / 120;
const GRAVITY = 24;
const JUMP_SPEED = 8.2;
const HURDLE_CLEARANCE = 0.3;
export const RAMP_LENGTH = 2.6;
export const RAMP_HEIGHT = 0.7;
const RAMP_LAUNCH = 9.2;
/** Seconds in the air after leaving a ramp at full height. */
export const RAMP_AIR = 0.836;
const LINK_TIME = 0.9;
const CRASH_SECONDS = 2;

/** Height above the track, t seconds after leaving a ramp. */
export const rampArc = (t: number) => RAMP_HEIGHT + RAMP_LAUNCH * t - (GRAVITY / 2) * t * t;

const SLIDE_RATE = (Math.PI * 2) / 28;
const SWAY_RATE = (Math.PI * 2) / 34;
/** How fast other skaters go, compared with the player. */
const TRAFFIC_PACE = 0.4;
const FLOW_PER_GATE = 0.012;
export const BOOST_LENGTH = 3;
export const BOOST_SPEED = 0.3;
const BOOST_TIME = 1.4;
export const COMBO_TIME = 2.8;

// Moving things follow the player's own progress, not the clock, so a level
// plays the same every time and can be learned.
export const coneX = (cone: Cone, z: number) =>
  cone.slide
    ? cone.x + cone.slide.range * Math.sin((z - cone.z) * SLIDE_RATE + cone.slide.phase)
    : cone.x;
export const trafficAt = (other: Traffic, z: number) => ({
  x: other.x + other.sway * Math.sin((z - other.z) * SWAY_RATE + other.phase),
  z: other.z + (z - other.z) * TRAFFIC_PACE,
});

/** The ideal line's x at a point along the course. */
export function lineAt(line: Course["line"], z: number): number {
  const next = line.findIndex((p) => p.z >= z);
  if (next <= 0) return line[next < 0 ? line.length - 1 : 0]?.x ?? 0;
  const a = line[next - 1];
  const b = line[next];
  const t = b.z > a.z ? (z - a.z) / (b.z - a.z) : 1;
  return a.x + (b.x - a.x) * t * t * (3 - 2 * t);
}

const LATE_GAIN = 0.3;

export function speedAt(course: Course, z: number): number {
  const along = z / (course.rise ?? course.length);
  const late = course.rise ? LATE_GAIN * Math.max(0, along - 1) : 0;
  return course.speed[0] + (course.speed[1] - course.speed[0]) * (Math.min(1, along) + late);
}

/** Where a rival is drawn when they reach z: clear of cones and over bars. */
export function rivalAt(course: Course, rival: Rival, z: number): { x: number; y: number } {
  // They keep to the far side, so they never hide the player's next gate, and
  // line up beside the player before easing onto that path by the first cone.
  const path = (at: number) =>
    Math.max(-2.3, Math.min(2.3, -rival.wide * lineAt(course.line, at)));
  const settle = course.cones[0]?.z ?? 14;
  const outside = -Math.sign(lineAt(course.line, settle)) || 1;
  const x = path(z) + outside * 1.2 * rival.wide * Math.max(0, 1 - z / settle);
  const speed = speedAt(course, z);
  let y = 0;
  for (const bar of course.hurdles) {
    const t = (z - bar.z) / (speed * 0.34);
    y = Math.max(y, 1.4 * (1 - t * t));
  }
  for (const ramp of course.ramps) {
    const along = z - ramp.z;
    if (along < 0 || Math.abs(path(ramp.z) - ramp.x) > ramp.hw) continue;
    if (along <= RAMP_LENGTH) y = Math.max(y, (RAMP_HEIGHT * along) / RAMP_LENGTH);
    else y = Math.max(y, rampArc((along - RAMP_LENGTH) / speed));
  }
  return { x, y };
}

export interface RunOptions {
  hearts?: number;
  extraTime?: number;
  /** Multiplies the rival's pace. */
  rivalPace?: number;
}

export function createRun(course: Course, opts: RunOptions = {}): Run {
  return {
    course,
    status: "run",
    time: 0,
    x: 0,
    vx: 0,
    y: 0,
    vy: 0,
    air: false,
    ramp: -1,
    launched: false,
    linkTime: 0,
    z: 0,
    speed: course.speed[0],
    clock: course.time ? course.time + (opts.extraTime ?? 0) : 0,
    hearts: opts.hearts ?? 3,
    maxHearts: opts.hearts ?? 3,
    hits: 0,
    stage: 0,
    stageHits: 0,
    safe: 0,
    slow: 0,
    jumpQueued: 0,
    score: 0,
    stars: 0,
    grazes: 0,
    gates: 0,
    gateStreak: 0,
    bestGateStreak: 0,
    routes: 0,
    calls: 0,
    jumps: 0,
    airStars: 0,
    links: 0,
    movingGrazes: 0,
    passes: 0,
    flow: 0,
    boosts: 0,
    boost: 0,
    boostTime: 0,
    combo: 0,
    comboTime: 0,
    bestCombo: 0,
    rivalPace: opts.rivalPace ?? 1,
    rivalZ: course.rivals.map(() => 0),
    lead: 0,
    place: 1,
    coneGap: new Float32Array(course.cones.length).fill(9),
    coneDone: new Uint8Array(course.cones.length),
    starDone: new Uint8Array(course.stars.length),
    gateDone: new Uint8Array(course.gates.length),
    routeDone: new Uint8Array(course.routes.length),
    callDone: new Uint8Array(course.calls.length),
    hurdleDone: new Uint8Array(course.hurdles.length),
    clockDone: new Uint8Array(course.clocks.length),
    trafficDone: new Uint8Array(course.traffic.length),
    boostDone: new Uint8Array(course.boosts.length),
  };
}

/** Make room for items added to an endless course since the run began. */
export function growRun(run: Run) {
  const { course } = run;
  const longer = (done: Uint8Array, length: number) => {
    if (done.length === length) return done;
    const next = new Uint8Array(length);
    next.set(done);
    return next;
  };
  const gaps = new Float32Array(course.cones.length).fill(9);
  gaps.set(run.coneGap);
  run.coneGap = gaps;
  run.coneDone = longer(run.coneDone, course.cones.length);
  run.starDone = longer(run.starDone, course.stars.length);
  run.gateDone = longer(run.gateDone, course.gates.length);
  run.routeDone = longer(run.routeDone, course.routes.length);
  run.callDone = longer(run.callDone, course.calls.length);
  run.hurdleDone = longer(run.hurdleDone, course.hurdles.length);
  run.clockDone = longer(run.clockDone, course.clocks.length);
  run.trafficDone = longer(run.trafficDone, course.traffic.length);
  run.boostDone = longer(run.boostDone, course.boosts.length);
}

export function stepRun(run: Run, input: RunInput, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  if (input.jump) run.jumpQueued = 0.12;
  const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
  for (let i = 0; i < steps && run.status === "run"; i++) {
    tick(run, input, dt / steps, events);
  }
  return events;
}

function tick(run: Run, input: RunInput, dt: number, events: GameEvent[]) {
  const { course } = run;
  const emit = (type: EventType, base = 0, index = -1) => {
    const points = Math.round(base * (course.bonus ?? 1));
    run.score += points;
    events.push({ type, points, index });
  };
  /** Emit something the player did well, adding to the combo. */
  const move: Emit = (type, points = 0, index = -1) => {
    if (!course.combos) return emit(type, points, index);
    run.combo += 1;
    run.comboTime = COMBO_TIME;
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    emit(type, points + 4 * Math.min(15, run.combo - 1), index);
  };
  const crash = (type: "hit" | "trip" | "bump", index: number) => {
    if (run.safe > 0) return;
    run.hearts -= 1;
    run.hits += 1;
    run.stageHits += 1;
    run.gateStreak = 0;
    run.combo = run.comboTime = run.boostTime = 0;
    run.linkTime = 0;
    run.launched = false;
    run.safe = 1.8;
    run.slow = 1;
    if (course.time) run.clock = Math.max(0, run.clock - CRASH_SECONDS);
    emit(type, 0, index);
    if (run.hearts <= 0) {
      run.status = "failed";
      emit("failed");
    }
  };

  run.time += dt;
  run.safe = Math.max(0, run.safe - dt);
  run.slow = Math.max(0, run.slow - dt / 0.9);

  run.comboTime = Math.max(0, run.comboTime - dt);
  if (!run.comboTime) run.combo = 0;
  run.boostTime = Math.max(0, run.boostTime - dt);
  const burst = run.boostTime > 0 ? BOOST_SPEED : 0;
  run.boost += (burst - run.boost) * (1 - Math.exp(-6 * dt));

  if (course.rivals.length) {
    const wanted = FLOW_PER_GATE * Math.min(10, run.gateStreak);
    run.flow += (wanted - run.flow) * (1 - Math.exp(-2 * dt));
    course.rivals.forEach((rival, i) => {
      run.rivalZ[i] += speedAt(course, run.rivalZ[i]) * rival.pace * run.rivalPace * dt;
    });
  }
  run.speed = speedAt(course, run.z) * (1 + run.flow + run.boost) * (1 - 0.5 * run.slow);

  if (input.targetX !== null) {
    const wanted = Math.max(-9, Math.min(9, (input.targetX - run.x) * 12));
    run.vx += (wanted - run.vx) * (1 - Math.exp(-28 * dt));
  } else {
    const wanted = Math.max(-1, Math.min(1, input.steer)) * 6.6;
    run.vx += (wanted - run.vx) * (1 - Math.exp(-(wanted ? 9 : 12) * dt));
  }
  run.x += run.vx * dt;
  if (Math.abs(run.x) > EDGE) {
    run.x = Math.sign(run.x) * EDGE;
    run.vx = 0;
  }

  const before = run.z;
  run.z += run.speed * dt;
  const crossed = (z: number) => before < z && run.z >= z;

  moveUpDown(run, dt, emit, move);

  course.cones.forEach((cone, i) => {
    if (run.coneDone[i]) return;
    const dz = run.z - cone.z;
    if (dz < -1) return;
    if (dz > 0.8) {
      run.coneDone[i] = 2;
      const gap = run.coneGap[i];
      if (cone.graze && gap < GRAZE_GAP && run.safe <= 0) {
        run.grazes += 1;
        if (cone.slide) run.movingGrazes += 1;
        move("graze", Math.round(20 + 40 * (1 - gap / GRAZE_GAP)), i);
      }
      return;
    }
    if (run.y > CONE_CLEARANCE) return;
    const gap = Math.hypot(run.x - coneX(cone, run.z), dz) - CONE_RADIUS - SKATER_RADIUS;
    if (gap >= 0) {
      run.coneGap[i] = Math.min(run.coneGap[i], gap);
      return;
    }
    run.coneDone[i] = 1;
    crash("hit", i);
  });
  course.hurdles.forEach((hurdle, i) => {
    if (run.hurdleDone[i] || !crossed(hurdle.z)) return;
    const over = Math.abs(run.x - hurdle.x) < hurdle.hw + SKATER_RADIUS * 0.6;
    run.hurdleDone[i] = 1;
    if (!over) return;
    if (run.y >= HURDLE_CLEARANCE) {
      run.jumps += 1;
      move("clear", 40, i);
    } else {
      crash("trip", i);
    }
  });
  course.traffic.forEach((other, i) => {
    if (run.trafficDone[i]) return;
    const at = trafficAt(other, run.z);
    const dz = run.z - at.z;
    if (dz > 0.8) {
      run.trafficDone[i] = 2;
      run.passes += 1;
      move("pass", 40, i);
    } else if (Math.hypot(run.x - at.x, dz) < SKATER_RADIUS * 2 && run.safe <= 0) {
      run.trafficDone[i] = 1;
      crash("bump", i);
    }
  });
  if (run.status !== "run") return;

  course.boosts.forEach((strip, i) => {
    if (run.boostDone[i] || run.z < strip.z) return;
    if (run.z > strip.z + BOOST_LENGTH) {
      run.boostDone[i] = 2;
      return;
    }
    if (Math.abs(run.x - strip.x) > strip.hw || run.y > 0.3) return;
    run.boostDone[i] = 1;
    run.boosts += 1;
    run.boostTime = BOOST_TIME;
    move("boost", 40, i);
  });

  course.clocks.forEach((clock, i) => {
    if (run.clockDone[i] || !crossed(clock.z)) return;
    const caught = Math.abs(run.x - clock.x) <= 0.95;
    run.clockDone[i] = caught ? 1 : 2;
    if (!caught) return;
    run.clock += clock.seconds;
    emit("clock", 30, i);
  });
  if (course.time) {
    run.clock = Math.max(0, run.clock - dt);
    if (run.clock <= 0 && run.z < course.length) {
      run.status = "failed";
      emit("failed");
      return;
    }
  }

  course.stars.forEach((star, i) => {
    if (run.starDone[i] || Math.abs(run.z - star.z) > 0.6) return;
    if (Math.abs(run.x - star.x) > 0.7) return;
    if (Math.abs(run.y - (star.y ?? 0)) > (star.y ? 0.8 : 1)) return;
    run.starDone[i] = 1;
    run.stars += 1;
    if (star.y) run.airStars += 1;
    emit("star", star.y ? 35 : 25, i);
  });

  course.gates.forEach((gate, i) => {
    if (run.gateDone[i] || !crossed(gate.z)) return;
    if (Math.abs(run.x - gate.x) <= gate.hw) {
      run.gateDone[i] = 1;
      run.gates += 1;
      run.gateStreak += 1;
      run.bestGateStreak = Math.max(run.bestGateStreak, run.gateStreak);
      move("gate", 25 + 2 * Math.min(10, run.gateStreak), i);
    } else {
      run.gateDone[i] = 2;
      run.gateStreak = 0;
      run.combo = run.comboTime = 0;
      emit("miss", 0, i);
    }
  });

  course.routes.forEach((route, i) => {
    // 3 means the skater went in on the risky side and is still on it.
    if (crossed(route.z)) run.routeDone[i] = run.x * route.side > 0 ? 3 : 2;
    if (run.routeDone[i] === 3 && run.x * route.side <= 0) run.routeDone[i] = 2;
    if (crossed(route.end) && run.routeDone[i] === 3) {
      run.routeDone[i] = 1;
      run.routes += 1;
      emit("route", 60, i);
    }
  });

  course.calls.forEach((call, i) => {
    if (run.callDone[i] || !crossed(call.end)) return;
    const clean = course.gates.every((g, k) => g.call !== i || run.gateDone[k] === 1);
    run.callDone[i] = clean ? 1 : 2;
    if (!clean) return;
    run.calls += 1;
    emit("call", 60, i);
  });

  if (course.rivals.length) {
    run.lead = (run.z - Math.max(...run.rivalZ)) / speedAt(course, run.z);
    run.place = 1 + run.rivalZ.filter((z) => z > run.z).length;
    const home = run.rivalZ.filter((z) => z >= course.length).length;
    if (home >= course.place && run.z < course.length) {
      run.status = "failed";
      emit("failed");
      return;
    }
  }

  if (course.stages && crossed(course.stages[run.stage])) {
    run.stage += 1;
    emit("stage", 100, run.stage);
    const refill = run.stage <= (course.heartsUntil ?? 0);
    if (refill && !run.stageHits && run.hearts < run.maxHearts) {
      run.hearts += 1;
      emit("heart");
    }
    run.stageHits = 0;
  }

  if (run.z >= course.length) {
    run.status = "passed";
    emit("passed", 200 + 100 * Math.min(3, run.hearts));
  }
}

type Emit = (type: EventType, points?: number, index?: number) => void;

function moveUpDown(run: Run, dt: number, emit: Emit, move: Emit) {
  const { ramps } = run.course;
  const under = ramps.findIndex(
    (r) => run.z >= r.z && run.z <= r.z + RAMP_LENGTH && Math.abs(run.x - r.x) <= r.hw,
  );
  const floor = under < 0 ? 0 : (RAMP_HEIGHT * (run.z - ramps[under].z)) / RAMP_LENGTH;
  run.jumpQueued = Math.max(0, run.jumpQueued - dt);

  if (!run.air) {
    run.linkTime = Math.max(0, run.linkTime - dt);
    if (under >= 0) {
      // Rolling on from the side climbs quickly instead of snapping up.
      run.ramp = under;
      run.y = Math.min(floor, run.y + 8 * dt);
    } else if (run.ramp >= 0) {
      const ramp = run.ramp;
      run.ramp = -1;
      run.air = true;
      run.launched = run.z > ramps[ramp].z + RAMP_LENGTH;
      run.vy = run.launched ? RAMP_LAUNCH : 0;
      if (run.launched) {
        move("launch", 20, ramp);
        if (run.linkTime > 0) {
          run.links += 1;
          emit("link", 80, ramp);
        }
      }
    } else if (run.jumpQueued > 0) {
      run.jumpQueued = 0;
      run.air = true;
      run.launched = false;
      run.vy = JUMP_SPEED;
      emit("jump");
    }
    return;
  }

  run.y += run.vy * dt;
  run.vy -= GRAVITY * dt;
  if (run.y > floor || run.vy > 0) return;
  run.y = floor;
  run.vy = 0;
  run.air = false;
  run.ramp = under;
  run.linkTime = run.launched ? LINK_TIME : 0;
  run.launched = false;
  emit("land");
}
