import { buildChart, type Chart, type Lane, type Note, type Song } from "./songs.ts";

export type Quality = "perfect" | "great" | "good";

export const WINDOWS: Record<Quality, number> = { perfect: 0.06, great: 0.11, good: 0.16 };
const WORTH: Record<Quality, number> = { perfect: 1, great: 0.75, good: 0.45 };
const CHEER: Record<Quality, number> = { perfect: 2.5, great: 1.5, good: 0.5 };
const CHARGE: Record<Quality, number> = { perfect: 4, great: 2.5, good: 1 };
const FEVER_BEATS = 16;
/** Letting go this close to the end of a hold still counts as holding it. */
const EARLY_RELEASE = 0.16;

export type NoteState = "wait" | "holding" | "hit" | "dropped" | "miss";

export type ShowEvent =
  | { type: "hit"; note: Note; quality: Quality; early: boolean }
  | { type: "held" | "dropped" | "miss"; note: Note }
  /** Wrong pad for a "?" note; `lane` is what was pressed. */
  | { type: "wrong"; note: Note; lane: Lane }
  | { type: "stray"; lane: Lane }
  | { type: "demo"; lane: Lane; midi: number }
  | { type: "tip"; text: string }
  /** The three judges mark the part just finished, out of 10. */
  | { type: "judged"; marks: number[] }
  | { type: "milestone"; combo: number }
  | { type: "coached" | "feverReady" | "fever" | "feverEnd" };

export interface Show {
  song: Song;
  chart: Chart;
  time: number;
  status: "playing" | "passed" | "failed";
  notes: NoteState[];
  /** At Nationals and in Choreo Memory: the three judges' marks for each part so far. */
  marks: number[][];
  /** What each note earned, 0 to 1. */
  worth: number[];
  score: number;
  combo: number;
  bestCombo: number;
  crowd: number;
  /** Lives left, or null in a show the crowd decides. */
  hearts: number | null;
  /** The last round that cost a heart. */
  hurt: number;
  /** Coach phrases copied without a mistake. */
  rounds: number;
  /** Seconds either side of a note that still count. */
  reach: number;
  charge: number;
  feverUntil: number;
  counts: Record<Quality | "miss", number>;
  /** "?" notes hit. */
  coached: number;
  /** Long notes held to the end. */
  held: number;
  /** Times Fever was fired. */
  fevers: number;
  /** Notes and holds earned, out of `units`. */
  earned: number;
  units: number;
  assisted: boolean;
  events: ShowEvent[];
  /** Next entries not reached yet. */
  next: { note: number; tip: number; coach: number; demo: number; part: number };
}

export function createShow(song: Song, assisted = false): Show {
  const chart = buildChart(song);
  return {
    song,
    chart,
    time: -4 * chart.beat,
    status: "playing",
    notes: chart.notes.map(() => "wait"),
    marks: [],
    worth: chart.notes.map(() => 0),
    score: 0,
    combo: 0,
    bestCombo: 0,
    crowd: song.crowd ?? 60,
    hearts: song.hearts ?? null,
    hurt: -1,
    rounds: 0,
    reach: song.reach ?? WINDOWS.good,
    charge: 0,
    feverUntil: -Infinity,
    counts: { perfect: 0, great: 0, good: 0, miss: 0 },
    coached: 0,
    held: 0,
    fevers: 0,
    earned: 0,
    units: chart.notes.length + chart.notes.filter((n) => n.hold).length,
    assisted,
    events: [],
    next: { note: 0, tip: 0, coach: 0, demo: 0, part: 0 },
  };
}

export const inFever = (show: Show) => show.time < show.feverUntil;
export const accuracy = (show: Show) => Math.round((show.earned / show.units) * 100);

export function targetValue(show: Show): number {
  switch (show.song.target.kind) {
    case "perfects":
      return show.counts.perfect;
    case "combo":
      return show.bestCombo;
    case "coach":
      return show.coached;
    case "holds":
      return show.held;
    case "fevers":
      return show.fevers;
    case "rounds":
      return show.rounds;
  }
}

function earn(show: Show, units: number) {
  show.earned += units;
  const combo = 1 + Math.min(show.combo, 50) / 100;
  show.score += (show.song.par / show.units) * units * combo * (inFever(show) ? 2 : 1);
}

function moveCrowd(show: Show, by: number) {
  show.crowd = Math.max(0, Math.min(100, show.crowd + (by < 0 && show.assisted ? by / 2 : by)));
  if (show.crowd === 0 && show.hearts === null) show.status = "failed";
}

function lose(show: Show, note: Note, lane?: Lane) {
  show.notes[note.id] = "miss";
  show.counts.miss++;
  show.combo = 0;
  moveCrowd(show, -show.song.drain);
  const round = show.chart.coaches.findIndex((c) => note.time >= c.turn && note.time < c.end);
  if (show.hearts !== null && round !== show.hurt) {
    // One slip often drags the next note with it, so a round costs one heart at most.
    show.hurt = round;
    if (--show.hearts === 0) show.status = "failed";
  }
  show.events.push(lane === undefined ? { type: "miss", note } : { type: "wrong", note, lane });
}

/** Closest waiting note within reach that passes the test. */
function nearest(show: Show, at: number, test: (note: Note) => boolean): Note | null {
  let best: Note | null = null;
  let gap = show.reach;
  for (let i = show.next.note; i < show.chart.notes.length; i++) {
    const note = show.chart.notes[i];
    if (note.time - at > show.reach) break;
    const distance = Math.abs(note.time - at);
    if (show.notes[i] === "wait" && distance <= gap && test(note)) {
      best = note;
      gap = distance;
    }
  }
  return best;
}

/** Press a pad. `at` is the exact moment of the press, which can fall between frames. */
export function press(show: Show, lane: Lane, at = show.time) {
  if (show.status !== "playing") return;
  const note = nearest(show, at, (n) => n.lane === lane);
  if (!note) {
    const asked = nearest(show, at, (n) => n.memory);
    if (asked) return lose(show, asked, lane);
    show.events.push({ type: "stray", lane });
    // Tapping along in a gap is harmless. Mashing while notes are close is not.
    const { notes } = show.chart;
    const busy = notes.some(
      (n, i) => i >= show.next.note && show.notes[i] === "wait" && Math.abs(n.time - at) < 0.4,
    );
    if (busy) {
      show.combo = 0;
      moveCrowd(show, -2);
    }
    return;
  }

  const gap = Math.abs(note.time - at);
  const quality: Quality =
    gap <= WINDOWS.perfect ? "perfect" : gap <= WINDOWS.great ? "great" : "good";
  show.notes[note.id] = note.hold ? "holding" : "hit";
  show.worth[note.id] = WORTH[quality];
  show.counts[quality]++;
  show.combo++;
  show.bestCombo = Math.max(show.bestCombo, show.combo);
  earn(show, WORTH[quality]);
  moveCrowd(show, CHEER[quality]);
  show.events.push({ type: "hit", note, quality, early: at < note.time });
  if (show.combo === 10 || show.combo % 25 === 0) {
    show.events.push({ type: "milestone", combo: show.combo });
  }

  const rate = show.song.chargeRate ?? 1;
  let charge = inFever(show) ? 0 : CHARGE[quality] * rate;
  if (note.memory) {
    show.coached++;
    const phrase = show.chart.coaches.find((c) => note.time >= c.turn && note.time < c.end);
    const clean = show.chart.notes.every(
      (n) => !phrase || n.time < phrase.turn || n.time >= phrase.end || show.notes[n.id] === "hit",
    );
    if (clean) {
      show.rounds++;
      charge += 25 * rate;
      moveCrowd(show, 10);
      show.events.push({ type: "coached" });
    }
  }
  const before = show.charge;
  show.charge = Math.min(100, show.charge + charge);
  if (before < 100 && show.charge === 100) show.events.push({ type: "feverReady" });
}

export function release(show: Show, lane: Lane, at = show.time) {
  const note = show.chart.notes.find((n) => n.lane === lane && show.notes[n.id] === "holding");
  if (!note || show.status !== "playing") return;
  const left = note.time + note.hold - at;
  if (left <= EARLY_RELEASE) {
    finishHold(show, note);
    return;
  }
  show.notes[note.id] = "dropped";
  moveCrowd(show, -2);
  show.events.push({ type: "dropped", note });
}

function holdLeft(show: Show, note: Note, from: number) {
  return Math.max(0, Math.min(note.hold, note.time + note.hold - from)) / note.hold;
}

function finishHold(show: Show, note: Note) {
  earn(show, holdLeft(show, note, show.time));
  show.notes[note.id] = "hit";
  show.held++;
  moveCrowd(show, 1.5);
  show.events.push({ type: "held", note });
}

export function fireFever(show: Show): boolean {
  if (show.status !== "playing" || show.charge < 100 || inFever(show)) return false;
  show.charge = 0;
  show.fevers++;
  show.feverUntil = show.time + FEVER_BEATS * show.chart.beat;
  show.events.push({ type: "fever" });
  return true;
}

export function step(show: Show, dt: number) {
  if (show.status !== "playing") return;
  const { chart, next, events } = show;
  const hot = inFever(show);
  const from = show.time;
  show.time += dt;
  if (hot && !inFever(show)) events.push({ type: "feverEnd" });

  while (chart.tips[next.tip]?.time <= show.time) {
    events.push({ type: "tip", text: chart.tips[next.tip++].text });
  }
  while (chart.coaches[next.coach]) {
    const coach = chart.coaches[next.coach];
    const demo = coach.demos[next.demo];
    if (demo && demo.time <= show.time) {
      events.push({ type: "demo", lane: demo.lane, midi: demo.midi });
      next.demo++;
    } else if (!demo && show.time >= coach.end) {
      next.coach++;
      next.demo = 0;
    } else break;
  }

  for (let i = next.note; i < chart.notes.length; i++) {
    const note = chart.notes[i];
    if (note.time > show.time) break;
    if (show.notes[i] === "wait" && show.time - note.time > show.reach) {
      lose(show, note);
      if (show.status !== "playing") return;
    } else if (show.notes[i] === "holding") {
      if (show.time >= note.time + note.hold) finishHoldAt(show, note, from);
      else earn(show, holdLeft(show, note, from) - holdLeft(show, note, show.time));
    }
  }
  while (
    next.note < chart.notes.length &&
    show.notes[next.note] !== "wait" &&
    show.notes[next.note] !== "holding"
  ) {
    next.note++;
  }

  // Wait out the last note's window, unless the song is over.
  const part = chart.parts[next.part];
  if (part && show.time >= Math.min(chart.duration, part.end + show.reach)) {
    next.part++;
    if (show.song.venue === 3 || show.hearts !== null) {
      const marks = markPart(show, part);
      show.marks.push(marks);
      events.push({ type: "judged", marks });
    }
  }

  if (show.time >= chart.duration) show.status = "passed";
}

/** Three judges who nearly agree: one strict, one fair, one kind. */
function markPart(show: Show, { start, end }: { start: number; end: number }): number[] {
  const notes = show.chart.notes.filter((n) => n.time >= start && n.time < end);
  const average = notes.reduce((sum, n) => sum + show.worth[n.id], 0) / notes.length;
  return [-0.3, 0, 0.2].map((lean) => {
    const mark = 4 + average * 6 + (average === 1 ? 0 : lean);
    return Math.round(Math.min(10, mark) * 10) / 10;
  });
}

/** Each judge's average mark for the whole show, or none when nobody is judging. */
export function finalMarks({ marks }: Show): number[] {
  if (!marks.length) return [];
  return [0, 1, 2].map((judge) => marks.reduce((sum, part) => sum + part[judge], 0) / marks.length);
}

/** The hold ran out during this step, so only the part since `from` is still owed. */
function finishHoldAt(show: Show, note: Note, from: number) {
  earn(show, holdLeft(show, note, from));
  finishHold(show, note);
}
