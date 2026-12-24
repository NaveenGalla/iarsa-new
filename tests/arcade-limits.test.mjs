import assert from "node:assert/strict";
import test from "node:test";
import { CHOREO, createChoreo } from "../src/app/games/remix/choreo.ts";
import { createShow } from "../src/app/games/remix/engine.ts";
import { SONGS } from "../src/app/games/remix/songs.ts";
import { TWISTS } from "../src/app/games/remix/daily.ts";
import { LEVELS, buildCourse } from "../src/app/games/slalom/levels.ts";
import { LEAST_PER_MOVE, SCORE_LIMITS } from "../src/modules/arcade/domain/leaderboard.ts";

const limits = (label) => SCORE_LIMITS.find((mode) => mode.label.startsWith(label)).most;
const VENUES = ["rookie", "club", "national"];
const WORLDS = ["rookie", "club", "club", "national"];

// A full combo pays half as much again, and fever doubles it.
const mostFor = (song) => song.par * 1.5 * 2;
const leastPerHit = (song) => (song.par / createShow(song).units) * 0.45;

test("no Routine Remix show can beat its limit", () => {
  for (const song of SONGS) {
    const level = VENUES[song.venue - 1];
    assert.ok(mostFor(song) <= limits("Tour")[level], song.name);
    assert.ok(leastPerHit(song) >= LEAST_PER_MOVE, song.name);
    for (const twist of TWISTS) {
      const twisted = { ...song, ...twist.apply(song) };
      assert.ok(mostFor(twisted) <= limits("Daily")[level], `${song.name}, ${twist.name}`);
      assert.ok(leastPerHit(twisted) >= LEAST_PER_MOVE, `${song.name}, ${twist.name}`);
    }
  }
  for (const level of Object.keys(CHOREO)) {
    assert.ok(mostFor(createChoreo(level)) <= limits("Choreo")[level], level);
  }
});

test("no slalom level can beat its limit", () => {
  for (const level of LEVELS) {
    const c = buildCourse(level);
    // The most a combo adds to each move, then every item in the course at its best price.
    const combo = c.combos ? 60 : 0;
    const most =
      c.stars.reduce((sum, star) => sum + (star.y ? 35 : 25), 0) +
      c.cones.filter((cone) => cone.graze).length * (60 + combo) +
      (c.hurdles.length + c.traffic.length + c.boosts.length) * (40 + combo) +
      c.gates.length * (45 + combo) +
      c.ramps.length * (100 + combo) +
      c.clocks.length * 30 +
      (c.routes.length + c.calls.length) * 60 +
      500;
    assert.ok(most * (c.bonus ?? 1) <= limits("Level")[WORLDS[level.world - 1]], `${level.id}: ${most}`);
  }
});

test("the server knows every song, twist and level by name", () => {
  const names = (label) => SCORE_LIMITS.find((mode) => mode.label.startsWith(label)).names;
  assert.deepEqual(names("Tour"), SONGS.map((song) => song.name));
  assert.deepEqual(names("Daily"), TWISTS.map((twist) => twist.name));
  assert.deepEqual(names("Level"), LEVELS.map((level) => `${level.id} ${level.name}`));
});
