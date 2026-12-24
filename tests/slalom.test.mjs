import assert from "node:assert/strict";
import test from "node:test";
import { coneX, createRun, lineAt, rivalAt, stepRun, trafficAt } from "../src/app/games/slalom/engine.ts";
import { ENDLESS_ROOM, HEARTS_UNTIL, SECTIONS, createEndless } from "../src/app/games/slalom/endless.ts";
import { LEVELS, WORLDS, buildCourse } from "../src/app/games/slalom/levels.ts";
import {
  isUnlocked,
  isWorldOpen,
  mergeLevel,
  sanitizeLevels,
  starsFor,
} from "../src/app/games/slalom/progress.ts";

const DT = 1 / 60;
const idle = { steer: 0, targetX: null, jump: false };

function course(parts = {}) {
  return {
    length: 60,
    speed: [10, 10],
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
    time: 0,
    hints: [],
    line: [],
    ...parts,
  };
}

function play(run, input = idle, dt = DT) {
  const events = [];
  for (let i = 0; i < 20000 && run.status === "run"; i++) {
    events.push(...stepRun(run, typeof input === "function" ? input(run) : input, dt));
  }
  return events;
}

const hops = (run) => {
  const next = run.course.hurdles.find((h, i) => !run.hurdleDone[i] && h.z > run.z);
  return Boolean(next) && !run.air && next.z - run.z < run.speed * 0.2;
};
const dragBot = (run) => ({
  ...idle,
  jump: hops(run),
  targetX: lineAt(run.course.line, run.z + run.speed / 12),
});
const keyBot = (run) => {
  const gap = lineAt(run.course.line, run.z + run.speed * 0.22) - run.x;
  return { ...idle, jump: hops(run), steer: Math.abs(gap) < 0.18 ? 0 : Math.sign(gap) };
};

test("touching a cone costs one heart, and only one", () => {
  const run = createRun(course({ cones: [{ x: 0, z: 20, graze: true }, { x: 0, z: 22, graze: true }] }));
  const events = play(run);
  assert.equal(run.hearts, 2);
  assert.equal(events.filter((e) => e.type === "hit").length, 1);
  assert.equal(run.status, "passed");
});

test("a visible gap is never a hit, and only a close pass is a graze", () => {
  for (const [x, grazes] of [[0.6, 1], [0.85, 1], [1.0, 0], [1.6, 0]]) {
    const run = createRun(course({ cones: [{ x, z: 20, graze: true }] }));
    play(run);
    assert.equal(run.hits, 0, `hit at ${x}`);
    assert.equal(run.grazes, grazes, `graze at ${x}`);
  }
});

test("a closer graze pays more", () => {
  const points = [0.6, 0.85].map((x) => {
    const run = createRun(course({ cones: [{ x, z: 20, graze: true }] }));
    return play(run).find((e) => e.type === "graze").points;
  });
  assert.ok(points[0] > points[1]);
});

test("jumping clears a cone", () => {
  const run = createRun(course({ cones: [{ x: 0, z: 20, graze: true }] }));
  play(run, (r) => ({ ...idle, jump: r.z > 17 && r.z < 17.5 }));
  assert.equal(run.hits, 0);
});

test("a long frame cannot skip a cone", () => {
  const run = createRun(course({ cones: [{ x: 0, z: 20, graze: true }] }));
  play(run, idle, 0.25);
  assert.equal(run.hits, 1);
});

test("losing every heart fails the run", () => {
  const cones = [10, 30, 50].map((z) => ({ x: 0, z, graze: true }));
  const run = createRun(course({ cones }));
  play(run);
  assert.equal(run.status, "failed");
});

test("steering builds up and stays on the track", () => {
  const run = createRun(course({ length: 500 }));
  stepRun(run, { ...idle, steer: 1 }, DT);
  const first = run.x;
  stepRun(run, { ...idle, steer: 1 }, DT);
  assert.ok(first > 0 && run.x - first > first);
  play(run, { ...idle, steer: 1 });
  assert.ok(run.x <= 3.1);
});

test("missing a gate ends the gate streak", () => {
  const gates = [10, 20, 30, 40].map((z, i) => ({ z, x: i === 2 ? 2.5 : 0, hw: 0.9 }));
  const run = createRun(course({ gates }));
  play(run);
  assert.equal(run.bestGateStreak, 2);
  assert.equal(run.gates, 3);
});

for (const level of LEVELS) {
  test(`${level.id} can be mastered, lasts 40-75 s and scores in range`, () => {
    const run = createRun(buildCourse(level));
    play(run, dragBot);
    assert.equal(run.status, "passed");
    assert.equal(starsFor(level, run, false), 7);
    assert.ok(run.time >= 40 && run.time <= 75, `time ${run.time}`);
    const most = [3000, 3900, 4800, 7000][level.world - 1];
    assert.ok(run.score >= 1400 && run.score <= most, `score ${run.score}`);
  });
  test(`${level.id} can be passed with keys`, () => {
    const run = createRun(buildCourse(level));
    play(run, keyBot);
    assert.equal(run.status, "passed");
  });
  test(`${level.id} needs steering`, () => {
    const run = createRun(buildCourse(level));
    play(run);
    assert.notEqual(starsFor(level, run, false), 7);
  });
}

for (const level of LEVELS.filter((l) => l.world === 2)) {
  test(`${level.id} needs jumping`, () => {
    const run = createRun(buildCourse(level));
    play(run, (r) => ({ ...dragBot(r), jump: false }));
    assert.notEqual(starsFor(level, run, false), 7);
  });
}

const jumpNear = (z) => (r) => ({ ...idle, jump: r.z > z - 3 && r.z < z - 2 });

test("a hurdle costs a heart unless it is jumped or skated around", () => {
  const hurdles = [{ x: 0, z: 20, hw: 1 }];
  const flat = createRun(course({ hurdles }));
  play(flat);
  assert.deepEqual([flat.hits, flat.jumps], [1, 0]);
  const jumped = createRun(course({ hurdles }));
  play(jumped, jumpNear(20));
  assert.deepEqual([jumped.hits, jumped.jumps], [0, 1]);
  const around = createRun(course({ hurdles }));
  play(around, { ...idle, targetX: 2 });
  assert.deepEqual([around.hits, around.jumps], [0, 0]);
});

test("a ramp launches the skater to air stars a normal roll cannot reach", () => {
  const stars = [{ x: 0, z: 26.6, y: 2.4 }];
  const ramped = createRun(course({ stars, ramps: [{ x: 0, z: 20, hw: 1 }] }));
  const events = play(ramped);
  assert.equal(events.filter((e) => e.type === "launch").length, 1);
  assert.equal(ramped.airStars, 1);
  const flat = createRun(course({ stars }));
  play(flat);
  assert.equal(flat.airStars, 0);
});

test("only ramps taken back to back are linked", () => {
  const links = (gap) => {
    const ramps = [{ x: 0, z: 20, hw: 1 }, { x: 0, z: 22.6 + 8.4 + gap, hw: 1 }];
    const run = createRun(course({ ramps }));
    play(run);
    return run.links;
  };
  assert.equal(links(4), 1);
  assert.equal(links(12), 0);
});

test("the clock runs down, clocks add time, and a crash costs 2 seconds", () => {
  const late = createRun(course({ time: 4 }));
  play(late);
  assert.equal(late.status, "failed");
  assert.equal(late.hearts, 3);
  const saved = createRun(course({ time: 4, clocks: [{ x: 0, z: 20, seconds: 5 }] }));
  play(saved);
  assert.equal(saved.status, "passed");
  assert.ok(Math.abs(saved.clock - 3) < 0.1, `clock ${saved.clock}`);
  const hurdles = [{ x: 0, z: 20, hw: 1 }];
  const crashed = createRun(course({ time: 12, hurdles }));
  play(crashed);
  assert.ok(Math.abs(12 - 2 - crashed.time - crashed.clock) < 0.05);
  assert.equal(createRun(course({ time: 4 }), { extraTime: 10 }).clock, 14);
});

test("a sliding cone hits where it is, not where it started", () => {
  const cone = { x: 0, z: 20, graze: true, slide: { range: 1.3, phase: Math.PI / 2 } };
  assert.ok(Math.abs(coneX(cone, 20) - 1.3) < 1e-9);
  const middle = createRun(course({ cones: [cone] }));
  play(middle);
  assert.equal(middle.hits, 0);
  const side = createRun(course({ cones: [cone] }));
  play(side, { ...idle, targetX: 1.3 });
  assert.equal(side.hits, 1);
  const close = createRun(course({ cones: [cone] }));
  play(close, { ...idle, targetX: 0.56 });
  assert.deepEqual([close.hits, close.movingGrazes], [0, 1]);
});

test("a slower skater costs a heart to touch and counts when passed", () => {
  const traffic = [{ x: 0, z: 30, sway: 0, phase: 0 }];
  const bump = createRun(course({ traffic }));
  play(bump);
  assert.deepEqual([bump.hits, bump.passes], [1, 0]);
  const wide = createRun(course({ traffic }));
  play(wide, { ...idle, targetX: 1.2 });
  assert.deepEqual([wide.hits, wide.passes], [0, 1]);
});

test("a rival who finishes first ends the run, and an easier rival is slower", () => {
  const rival = (pace) => ({ rivals: [{ name: "R", pace, wide: 1 }] });
  const lost = createRun(course(rival(1.2)));
  play(lost);
  assert.equal(lost.status, "failed");
  assert.equal(lost.hearts, 3);
  const won = createRun(course(rival(0.8)));
  play(won);
  assert.equal(won.status, "passed");
  assert.ok(won.lead > 1);
  const eased = createRun(course(rival(1.2)), { rivalPace: 0.8 });
  play(eased);
  assert.equal(eased.status, "passed");
});

test("beating one of two rivals is enough when second place passes", () => {
  const rivals = [{ name: "A", pace: 0.8, wide: 1 }, { name: "B", pace: 1.2, wide: 1.75 }];
  const second = createRun(course({ rivals, place: 2 }));
  play(second);
  assert.deepEqual([second.status, second.place], ["passed", 2]);
  const needsFirst = createRun(course({ rivals }));
  play(needsFirst);
  assert.equal(needsFirst.status, "failed");
});

test("rivals are never drawn through a cone or a bar", () => {
  for (const level of LEVELS) {
    const c = buildCourse(level);
    for (const rival of c.rivals) {
      for (let z = 0; z < c.length; z += 0.25) {
        const at = rivalAt(c, rival, z);
        // The player can be ahead or behind, which moves sliding cones.
        for (const gap of [-12, -6, 0, 6, 12]) {
          for (const cone of c.cones) {
            const near = Math.hypot(at.x - coneX(cone, z + gap), z - cone.z);
            assert.ok(near > 0.48 || at.y > 0.6, `${level.id} ${rival.name} at ${z} m, ${near}`);
          }
        }
        for (const bar of c.hurdles) {
          assert.ok(Math.abs(z - bar.z) > 0.2 || at.y > 0.5, `${level.id} ${rival.name} bar`);
        }
      }
    }
  }
});

test("a boost strip gives a short burst of speed, only when skated over", () => {
  const boosts = [{ x: 0, z: 20, hw: 0.95 }];
  const plain = createRun(course());
  play(plain);
  const boosted = createRun(course({ boosts }));
  play(boosted);
  assert.equal(boosted.boosts, 1);
  assert.ok(boosted.time < plain.time - 0.2);
  assert.ok(boosted.boost < 0.05);
  const missed = createRun(course({ boosts }));
  play(missed, { ...idle, targetX: 2 });
  assert.equal(missed.boosts, 0);
});

test("quick moves build a combo; a pause, a miss or a hit ends it", () => {
  const gate = (z, x = 0) => ({ z, x, hw: 0.9 });
  const best = (parts) => {
    const run = createRun(course({ length: 90, combos: true, ...parts }));
    play(run);
    return run.bestCombo;
  };
  assert.equal(best({ gates: [gate(10), gate(20), gate(30), gate(40)] }), 4);
  assert.equal(best({ gates: [gate(10), gate(20), gate(50), gate(60), gate(70)] }), 3);
  assert.equal(best({ gates: [gate(10), gate(20), gate(30, 2.5), gate(40)] }), 2);
  const cones = [{ x: 0, z: 25, graze: true }];
  assert.equal(best({ cones, gates: [gate(10), gate(20), gate(30)] }), 2);
  assert.equal(best({ combos: false, gates: [gate(10), gate(20)] }), 0);
});

test("skipping one graze does not break a Style Heat combo", () => {
  const level = LEVELS.find((l) => l.id === "4-3");
  const c = buildCourse(level);
  const gateZ = new Set(c.gates.map((g) => g.z));
  // The first close pass of the last section, taken wide.
  const cone = c.cones.filter((k) => k.graze && !gateZ.has(k.z)).at(-3);
  const run = createRun(c);
  play(run, (r) => {
    const input = dragBot(r);
    const near = Math.abs(cone.z - r.z) < 6;
    return near ? { ...input, targetX: cone.x + Math.sign(input.targetX - cone.x) * 1.2 } : input;
  });
  assert.equal(run.hits, 0);
  assert.ok(run.bestCombo >= 15, `combo ${run.bestCombo}`);
});

test("a perfect Medal Final is worth a crown", () => {
  const run = createRun(buildCourse(LEVELS.at(-1)));
  play(run, dragBot);
  assert.ok(run.score >= 5600, `score ${run.score}`);
});

test("other skaters never skate through cones or bars", () => {
  for (const level of LEVELS) {
    const c = buildCourse(level);
    for (const other of c.traffic) {
      // From when they come into view until the player is well past.
      for (let z = other.z - 100; z < other.z + 10; z += 0.25) {
        const at = trafficAt(other, z);
        for (const cone of c.cones) {
          assert.ok(
            Math.hypot(at.x - coneX(cone, z), at.z - cone.z) > 0.6,
            `${level.id} skater met at ${other.z} touches a cone at ${cone.z}`,
          );
        }
        for (const bar of c.hurdles) {
          const near = Math.abs(at.z - bar.z) < 0.4 && Math.abs(at.x - bar.x) < bar.hw + 0.3;
          assert.ok(!near, `${level.id} skater met at ${other.z} touches a bar at ${bar.z}`);
        }
      }
    }
  }
});

test("an assisted pass earns only the first star", () => {
  const run = createRun(buildCourse(LEVELS[0]), { hearts: 5 });
  play(run, dragBot);
  assert.equal(starsFor(LEVELS[0], run, true), 1);
});

test("passing opens the next level", () => {
  assert.equal(isUnlocked({}, "1-1"), true);
  assert.equal(isUnlocked({}, "1-2"), false);
  const passed = mergeLevel(undefined, { passed: true, stars: 1, score: 100, time: 50 });
  assert.equal(isUnlocked({ "1-1": passed }, "1-2"), true);
});

test("a world opens on its boss or on enough stars", () => {
  const rec = (stars) => ({ stars, bestScore: 1, bestTime: 50, fails: 0 });
  assert.equal(WORLDS[1].starsToOpen, 10);
  assert.equal(isWorldOpen({}, 2), false);
  assert.equal(isWorldOpen({ "1-5": rec(1) }, 2), true);
  const nine = { "1-1": rec(7), "1-2": rec(7), "1-3": rec(7) };
  assert.equal(isWorldOpen(nine, 2), false);
  assert.equal(isWorldOpen({ ...nine, "1-4": rec(1) }, 2), true);
});

test("a worse replay never lowers a record", () => {
  const best = mergeLevel(undefined, { passed: true, stars: 3, score: 900, time: 48 });
  const worse = mergeLevel(best, { passed: true, stars: 5, score: 500, time: 60 });
  assert.deepEqual(worse, { stars: 7, bestScore: 900, bestTime: 48, fails: 0 });
  const failed = mergeLevel(worse, { passed: false, stars: 0, score: 999, time: 10 });
  assert.deepEqual(failed, { ...worse, fails: 1 });
});

test("damaged saved progress is ignored", () => {
  for (const raw of [undefined, null, 4, "x", []]) assert.deepEqual(sanitizeLevels(raw), {});
  assert.deepEqual(
    sanitizeLevels({
      "1-1": { stars: 99, bestScore: -5, bestTime: "x", fails: 2.7 },
      "1-2": null,
      "9-9": { stars: 7 },
    }),
    { "1-1": { stars: 3, bestScore: 0, bestTime: 0, fails: 2 } },
  );
});

test("skaters sharing a drawn figure are never in view together", () => {
  // scene.ts reuses eight figures and draws skaters from 6 m behind to 62 m ahead.
  for (const level of LEVELS) {
    const { traffic, length } = buildCourse(level);
    for (let z = 0; z < length; z += 2) {
      const seen = traffic
        .map((other, i) => ({ slot: i % 8, gap: trafficAt(other, z).z - z }))
        .filter(({ gap }) => gap >= -6 && gap <= 62)
        .map(({ slot }) => slot);
      assert.equal(new Set(seen).size, seen.length, `${level.id} at ${z} m`);
    }
  }
});

const DIFFICULTIES = ["rookie", "club", "national"];

function playEndless(endless, bot, seconds, each = () => {}) {
  const { run } = endless;
  const events = [];
  while (run.status === "run" && run.time < seconds) {
    endless.extend();
    events.push(...stepRun(run, bot(run), DT));
    each(run);
  }
  return events;
}

test("endless runs can be played without a hit or a missed gate, in every section", () => {
  for (const difficulty of DIFFICULTIES) {
    for (const [name, bot] of [["drag", dragBot], ["keys", keyBot]]) {
      for (let seed = 1; seed <= 6; seed++) {
        const endless = createEndless(difficulty, seed);
        const events = playEndless(endless, bot, 200);
        const at = `${difficulty} ${name} seed ${seed}`;
        assert.equal(endless.run.hits, 0, at);
        assert.ok(!events.some((e) => e.type === "miss"), at);
        assert.ok(endless.run.stage >= 5, at);
      }
    }
  }
});

test("an endless run gets faster, never ends by itself, and always has track in view", () => {
  const endless = createEndless("club", 3);
  const { run } = endless;
  const start = run.speed;
  let most = 0;
  playEndless(endless, dragBot, 300, (r) => {
    assert.ok(r.course.stages.at(-1) > r.z + 80);
    const { cones, stars, hurdles } = r.course;
    const posts = [...hurdles, ...hurdles];
    for (const items of [cones, stars, posts]) {
      const live = items.filter((item) => item.z > r.z - 10).length;
      if (live > most) most = live;
    }
  });
  assert.equal(run.status, "run");
  assert.ok(run.speed > start + 3);
  assert.ok(most <= ENDLESS_ROOM, `${most} items at once`);
});

test("a clean stage gives back a heart, but never above the maximum", () => {
  const endless = createEndless("rookie", 5);
  const { run } = endless;
  run.hearts = 1;
  const events = playEndless(endless, dragBot, 200);
  assert.equal(run.hearts, 3);
  assert.equal(events.filter((e) => e.type === "heart").length, 2);

  const rough = createEndless("rookie", 5);
  rough.run.hearts = 1;
  rough.run.stageHits = 1;
  const early = playEndless(rough, dragBot, 300, (r) => {
    if (r.stage === 1) r.status = "passed";
  });
  assert.equal(early.filter((e) => e.type === "heart").length, 0);
});

test("hearts stop coming back after stage 10", () => {
  const endless = createEndless("rookie", 4);
  const { run } = endless;
  let late = false;
  const events = playEndless(endless, dragBot, 600, (r) => {
    if (r.stage === HEARTS_UNTIL && !late) {
      late = true;
      r.hearts = 1;
    }
    if (r.stage === HEARTS_UNTIL + 2) r.status = "passed";
  });
  assert.equal(run.stage, HEARTS_UNTIL + 2);
  assert.equal(run.hearts, 1);
  assert.equal(events.filter((e) => e.type === "heart").length, 0);
});

test("endless repeats with the same seed, and difficulty multiplies points", () => {
  const [a, b] = [7, 7].map((seed) => createEndless("national", seed));
  assert.deepEqual(a.run.course.cones, b.run.course.cones);
  assert.notDeepEqual(a.run.course.cones, createEndless("national", 8).run.course.cones);
  const [star] = playEndless(a, dragBot, 5).filter((e) => e.type === "star");
  assert.equal(star.points, Math.round(25 * 1.45));
});

test("harder endless sections wait for later stages", () => {
  assert.equal(SECTIONS.filter((s) => s.from === 0).length >= 3, true);
  const { course } = createEndless("rookie", 2).run;
  assert.equal(course.traffic.length + course.ramps.length + course.boosts.length, 0);
});
