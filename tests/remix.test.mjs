import assert from "node:assert/strict";
import test from "node:test";
import { accuracy, createShow, fireFever, press, release, step } from "../src/app/games/remix/engine.ts";
import { ROUNDS, createChoreo } from "../src/app/games/remix/choreo.ts";
import { TWISTS, dailyRemix, dailyStreak, mergeDaily, sanitizeDaily } from "../src/app/games/remix/daily.ts";
import { isSongOpen, mergeSong, sanitizeSongs, starsFor } from "../src/app/games/remix/progress.ts";
import { SONGS, buildChart } from "../src/app/games/remix/songs.ts";

const DT = 1 / 60;

/** Plays a song, pressing each note `offset(note)` seconds late. Return null to skip a note. */
function play(song, { offset = () => 0, fever = true, assisted = false } = {}) {
  const show = createShow(song, assisted);
  const seen = {};
  const presses = show.chart.notes
    .map((note) => ({ note, late: offset(note) }))
    .filter(({ late }) => late !== null)
    .map(({ note, late }) => ({ note, at: note.time + late }))
    .sort((a, b) => a.at - b.at);
  const releases = presses
    .filter(({ note }) => note.hold)
    .map(({ note }) => ({ lane: note.lane, at: note.time + note.hold }));
  while (show.status === "playing") {
    step(show, DT);
    while (releases[0]?.at <= show.time) {
      const { lane, at } = releases.shift();
      release(show, lane, at);
    }
    while (presses[0]?.at <= show.time) {
      const { note, at } = presses.shift();
      press(show, note.lane, at);
    }
    if (fever) fireFever(show);
    for (const { type } of show.events.splice(0)) seen[type] = (seen[type] ?? 0) + 1;
  }
  return { show, seen };
}

for (const song of SONGS) {
  test(`${song.name}: chart is well formed`, () => {
    for (const section of song.sections) {
      for (const bar of section.lead) assert.match(bar, /^[1-9A-H.-]{16}$/, bar);
      assert.equal(section.chords.length, section.lead.length * (section.coach ? 2 : 1), section.name);
    }
    const { notes, beat, duration } = buildChart(song);
    assert.ok(duration > 50 && duration < 90, `${duration}s`);
    for (const note of notes) {
      const steps = note.time / (beat / 4);
      assert.ok(Math.abs(steps - Math.round(steps)) < 1e-6, "on the beat grid");
      const busy = notes.filter((n) => n.time <= note.time + 1e-6 && n.time + n.hold >= note.time - 1e-6);
      assert.ok(busy.length <= 2, `needs ${busy.length} fingers at ${note.time}`);
      assert.equal(new Set(busy.map((n) => n.lane)).size, busy.length, "one note per pad at a time");
    }
    const times = [...new Set(notes.map((n) => n.time))];
    times.slice(1).forEach((time, i) => assert.ok(time - times[i] > 0.1, `too fast at ${time}`));
    for (const lane of [0, 1, 2, 3]) {
      const own = notes.filter((n) => n.lane === lane);
      own.slice(1).forEach((n, i) => {
        assert.ok(n.time - own[i].time - own[i].hold > 0.1, `no time to lift at ${n.time}`);
        if (!own[i].hold) assert.ok(n.time - own[i].time > 0.2, `same pad too fast at ${n.time}`);
      });
      assert.ok(notes.filter((n) => n.lane === lane).length >= notes.length * 0.1, `lane ${lane} is used`);
    }
  });

  test(`${song.name}: a perfect show earns every star`, () => {
    const { show, seen } = play(song);
    assert.equal(show.status, "passed");
    assert.equal(show.counts.miss, 0);
    assert.equal(accuracy(show), 100);
    assert.equal(starsFor(show), 7);
    assert.ok(seen.fever >= 2, "Fever comes round at least twice");
    // Crown is 3,800: out of reach in the first venue, open in the other two.
    const [low, high] = [[1800, 3800], [3500, 4800], [4200, 6000]][song.venue - 1];
    assert.ok(show.score > low && show.score < high, `score ${show.score}`);
  });

  test(`${song.name}: doing nothing ends the show early`, () => {
    const { show } = play(song, { offset: () => null });
    assert.equal(show.status, "failed");
    assert.ok(show.time < show.chart.duration / 2);
  });

  test(`${song.name}: a shaky player missing 1 in 6 still finishes`, () => {
    const { show } = play(song, { offset: (n) => (n.id % 6 === 5 ? null : n.id % 2 ? 0.09 : -0.09) });
    assert.equal(show.status, "passed");
  });
}

const coachSong = SONGS.find((song) => song.target.kind === "coach");

test("coach targets cover every coach move", () => {
  for (const song of SONGS.filter(({ target }) => target.kind === "coach")) {
    assert.equal(song.target.count, buildChart(song).notes.filter((n) => n.memory).length, song.name);
  }
});

test("only Nationals has judges, who mark every part and reward good skating", () => {
  assert.equal(play(SONGS[0]).seen.judged, undefined);
  const song = SONGS.find(({ venue }) => venue === 3);
  const marks = (late) => {
    const show = createShow(song);
    const found = [];
    const notes = [...show.chart.notes];
    while (show.status === "playing" && found.length < 1) {
      step(show, DT);
      while (notes[0]?.time + late <= show.time) press(show, notes[0].lane, notes.shift().time + late);
      for (const event of show.events.splice(0)) if (event.type === "judged") found.push(event.marks);
    }
    return found[0];
  };
  assert.deepEqual(marks(0), [10, 10, 10]);
  assert.ok(marks(0.09).every((mark) => mark < 10 && mark > 7));
  assert.equal(play(song).seen.judged, buildChart(song).parts.length);
});

test("the coach shows each phrase before it is asked for", () => {
  const { seen, show } = play(coachSong);
  assert.equal(seen.demo, show.chart.notes.filter((n) => n.memory).length);
  assert.equal(seen.coached, show.chart.coaches.length);
});

test("the wrong pad on a coach move is a miss, not a stray tap", () => {
  const show = createShow(coachSong);
  const note = show.chart.notes.find((n) => n.memory);
  show.time = note.time;
  press(show, (note.lane + 1) % 4);
  assert.equal(show.events.at(-1).type, "wrong");
  assert.equal(show.counts.miss, 1);
});

test("mashing every pad fails", () => {
  const show = createShow(SONGS[0]);
  for (let frame = 0; show.status === "playing"; frame++) {
    step(show, DT);
    if (frame % 8 === 0) for (const lane of [0, 1, 2, 3]) press(show, lane);
  }
  assert.equal(show.status, "failed");
});

test("letting go of a hold early loses the rest of its points", () => {
  const show = createShow(SONGS[0]);
  const note = show.chart.notes.find((n) => n.hold);
  show.next.note = note.id;
  show.time = note.time;
  press(show, note.lane);
  step(show, note.hold / 2);
  release(show, note.lane);
  assert.equal(show.notes[note.id], "dropped");
  assert.ok(Math.abs(show.earned - 1.5) < 0.01);
});

test("Fever only fires when full, and doubles points", () => {
  const show = createShow(SONGS[0]);
  assert.equal(fireFever(show), false);
  show.charge = 100;
  const [first] = show.chart.notes;
  const plain = createShow(SONGS[0]);
  for (const s of [show, plain]) s.time = first.time;
  assert.equal(fireFever(show), true);
  press(show, first.lane);
  press(plain, first.lane);
  assert.ok(Math.abs(show.score - plain.score * 2) < 1e-6);
});

test("an assisted show drains half as fast", () => {
  const normal = play(SONGS[0], { offset: () => null }).show;
  const easier = play(SONGS[0], { offset: () => null, assisted: true }).show;
  assert.ok(easier.counts.miss >= normal.counts.miss * 2 - 1);
});

test("passing a song opens the next, and results never go backwards", () => {
  assert.equal(isSongOpen({}, SONGS[0].id), true);
  assert.equal(isSongOpen({}, SONGS[1].id), false);
  const first = mergeSong(undefined, { passed: true, stars: 5, score: 900, accuracy: 70 });
  assert.equal(isSongOpen({ [SONGS[0].id]: first }, SONGS[1].id), true);
  assert.deepEqual(mergeSong(first, { passed: true, stars: 3, score: 400, accuracy: 85 }), {
    stars: 7, bestScore: 900, bestAccuracy: 85, fails: 0,
  });
  assert.equal(mergeSong(first, { passed: false, stars: 0, score: 0, accuracy: 0 }).fails, 1);
});

test("damaged saves are cleaned", () => {
  assert.deepEqual(sanitizeSongs(null), {});
  assert.deepEqual(sanitizeSongs({ nope: { stars: 7 }, [SONGS[0].id]: { stars: 99, bestScore: "x", bestAccuracy: 400 } }), {
    [SONGS[0].id]: { stars: 3, bestScore: 0, bestAccuracy: 100, fails: 0 },
  });
});

test("every pitch the band can play is a real number", () => {
  for (const song of SONGS) {
    const { bars, notes } = buildChart(song);
    const pitches = [...bars.flatMap((bar) => [bar.root, ...bar.chord]), ...notes.map((n) => n.midi)];
    assert.ok(pitches.every(Number.isFinite), song.name);
  }
});

const YEAR = Array.from({ length: 366 }, (_, i) =>
  new Date(Date.UTC(2026, 11, 22) + i * 86_400_000).toISOString().slice(0, 10),
);

test("the daily remix climbs through the week and uses every song and twist", () => {
  const year = YEAR.map((date) => ({ day: new Date(`${date}T00:00:00Z`).getUTCDay(), ...dailyRemix(date) }));
  for (const { day, base } of year) assert.equal(base.venue, day === 0 ? 3 : day <= 3 ? 1 : 2);
  assert.equal(new Set(year.map(({ base }) => base.id)).size, SONGS.length);
  assert.equal(new Set(year.map(({ twist }) => twist.name)).size, TWISTS.length);
  year.slice(1).forEach(({ base, date }, i) => assert.notEqual(base.id, year[i].base.id, date));
  assert.deepEqual(dailyRemix("2026-12-22"), dailyRemix("2026-12-22"));
});

test("every daily remix can be finished with three stars, and stays playable", () => {
  const remixes = new Map(YEAR.map(dailyRemix).map((r) => [r.base.id + r.twist.name, r]));
  for (const [name, { base, song }] of remixes) {
    const { show } = play(song);
    assert.equal(starsFor(show), 7, name);
    assert.ok(show.score < [3800, 5200, 6500][base.venue - 1], `${name} ${show.score}`);
    // Good, not perfect: some late presses and a miss in every twelve.
    const human = play(song, { offset: (n) => (n.id % 12 === 7 ? null : n.id % 3 ? 0.03 : 0.09) });
    assert.equal(human.show.status, "passed", name);
    const times = [...new Set(show.chart.notes.map((n) => n.time))];
    times.slice(1).forEach((time, i) => assert.ok(time - times[i] > 0.1, `${name} too fast at ${time}`));
  }
});

test("the daily streak grows day by day and breaks after a missed day", () => {
  const won = (prev, date, score = 100) => mergeDaily(prev, { date, passed: true, score });
  let record = won(null, "2026-12-30");
  record = won(record, "2026-12-31");
  record = won(record, "2027-01-01");
  assert.equal(record.streak, 3);
  assert.deepEqual(won(record, "2027-01-01", 900), { date: "2027-01-01", best: 900, streak: 3 });
  assert.deepEqual(mergeDaily(record, { date: "2027-01-02", passed: false, score: 5 }), record);
  assert.equal(dailyStreak(record, "2027-01-02"), 3);
  assert.equal(dailyStreak(record, "2027-01-03"), 0);
  assert.equal(won(record, "2027-01-03").streak, 1);
  assert.equal(sanitizeDaily({ date: "soon" }), null);
  assert.deepEqual(sanitizeDaily({ date: "2027-01-01", best: -4, streak: "x" }), { date: "2027-01-01", best: 0, streak: 1 });
});

for (const [level, low, high] of [["rookie", 1800, 2800], ["club", 2800, 3800], ["national", 3800, 5200]]) {
  test(`Choreo Memory ${level}: grows a move each round, on the beat, and can be cleared`, () => {
    const song = createChoreo(level);
    const chart = buildChart(song);
    assert.equal(chart.bars.length, song.sections.reduce((sum, s) => sum + s.lead.join("").length / 16 * (s.coach ? 2 : 1), 0));
    assert.deepEqual(chart.coaches.map((c) => c.demos.length), [3, 4, 5, 6, 7, 8, 9, 10]);
    chart.coaches.forEach((c, i) => {
      const asked = chart.notes.filter((n) => n.time >= c.turn && n.time < c.end);
      assert.deepEqual(asked.map((n) => n.lane), c.demos.map((d) => d.lane));
      asked.forEach((n, k) => assert.ok(Math.abs(n.time - c.demos[k].time - (c.turn - c.start)) < 1e-6));
      assert.ok(c.turn - c.demos.at(-1).time > chart.beat * 1.9 && !(chart.coaches[i + 1]?.start < c.end - 1e-6));
    });
    const { show, seen } = play(song);
    assert.equal(starsFor(show), 7);
    assert.equal(show.rounds, ROUNDS);
    assert.equal(seen.judged, ROUNDS);
    assert.ok(show.score > low && show.score < high, `score ${show.score}`);
  });
}

test("Choreo Memory: a round costs one heart at most, and the last heart ends it", () => {
  const song = createChoreo("club");
  const show = createShow(song);
  const { coaches, notes } = show.chart;
  while (show.time < coaches[0].end + 0.3) step(show, DT);
  assert.equal(show.counts.miss, 3);
  assert.equal(show.hearts, 1);
  assert.equal(show.status, "playing");
  while (show.status === "playing") step(show, DT);
  assert.ok(show.time < notes[4].time + 0.3, "ended on the first slip of round 2");
});

test("Choreo Memory: a slightly late press still counts", () => {
  const { show } = play(createChoreo("national"), { offset: () => 0.2 });
  assert.equal(show.status, "passed");
  assert.equal(show.counts.miss, 0);
});
