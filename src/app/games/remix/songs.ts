export type Lane = 0 | 1 | 2 | 3;

/**
 * Each lead bar is 16 steps; a coach phrase may run over several. A digit is a note of the scale, `-` holds it, `.` is silence.
 * A letter is the same note as a double: A is 1, B is 2, up to H for 8.
 */
export interface Section {
  name: string;
  /** Scale step of the chord in each bar. */
  chords: string;
  lead: string[];
  /** How full the band plays, 0 to 3. */
  energy: 0 | 1 | 2 | 3;
  /** The coach plays each phrase, then the player repeats it from memory. */
  coach?: boolean;
  tip?: string;
}

export interface SongTarget {
  kind: "perfects" | "combo" | "coach" | "holds" | "fevers" | "rounds";
  count: number;
  text: string;
}

export interface Song {
  id: string;
  venue: 1 | 2 | 3;
  name: string;
  about: string;
  bpm: number;
  /** MIDI note of the first scale step in the lead. */
  root: number;
  scale: number[];
  sections: Section[];
  target: SongTarget;
  /** Score for a full set of Perfects before combo and Fever bonuses. */
  par: number;
  /** Crowd lost per miss. */
  drain: number;
  /** Lives. A round with a mistake costs one, and the crowd never leaves. */
  hearts?: number;
  /** Seconds either side of a note that still count. */
  reach?: number;
  /** Where the crowd meter starts. */
  crowd?: number;
  /** Multiplies how fast Fever charges. */
  chargeRate?: number;
  /** Swap the pads left to right. */
  mirror?: boolean;
  /** Fade notes out before they arrive. */
  vanish?: boolean;
}

export const VENUES = [
  { id: 1, name: "Practice Rink", about: "String lights, home crowd. Learn every move." },
  { id: 2, name: "City Show", about: "Downtown at night. Faster songs, bigger jumps." },
  { id: 3, name: "Nationals Night", about: "Floodlights, a full arena and three judges." },
] as const;

export const MAJOR = [0, 2, 4, 5, 7, 9, 11, 12, 14];
const MINOR = [0, 2, 3, 5, 7, 8, 10, 12, 14];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11, 12, 14];
const REST = "................";

const firstLapChorus = ["5...5.6.8...6...", "5...3...2-------", "6...6.5.3...5...", "4...3.2.1-------"];
const bounceHook = ["8...7.5.3...5...", "6...5.3.H.......", "8...7.5.3...5...", "4.3.2.3.A......."];
const callHook = ["5.6.8.6.5.3.5...", "6...C...A.......", "5.6.8.6.5.3.1...", "2...3...H......."];

const beachHook = ["8..6..5.6...5...", "3..5..6.5-------", "6..5..3.5...3...", "4..3..2.1-------"];
const marketHook = [
  "8.7.5...8.7.5...", "6.5.3...C.......", "5.4.3...5.4.3...", "1.3.5.7.H.......",
  "8.7.5.3.1.3.5...", "6.5.3.5.C.......", "135.8...135.8...", "7...5...A.......",
];
const cityHook = [
  "8...8.6.5...3...", "A...C...5-------", "6...6.5.3...5...", "C...A...8-------",
  "8...8.6.5.3.1.3.", "A...C...A...C...", "6.5.3.5.6.5.3.1.", "E...H...A.......",
];
const programHook = [
  "135.135.8...5...", "6.5.3.1.C.......", "135.135.8...7...", "5...4...H.......",
  "8.7.5.3.8.7.5.3.", "6.5.3.1.A...C...", "531.531.1.3.5.8.", "7.5.4.2.A.......",
];
const choiceHook = [
  "8.5.8.5.3.5.8...", "6.5.3...A...C...", "5.3.5.3.1.3.5...", "7...5...H.......",
  "8.5.8.5.3.5.8...", "6.5.3.1.A...C...", "135.8...135.8...", "7.5.3.1.A.......",
];
const podiumHook = [
  "5.6.8.6.5.3.1.3.", "5...8...H.......", "6.5.3.5.6.5.3.1.", "4...3...C.......",
  "5.6.8.6.5.3.1.3.", "5...8...A...C...", "8.6.5.3.1.3.5.8.", "E...H...A.......",
];

export const SONGS: Song[] = [
  {
    id: "r1-1",
    venue: 1,
    name: "First Lap",
    about: "Taps and long holds at an easy pace.",
    bpm: 96,
    root: 72,
    scale: MAJOR,
    par: 1400,
    drain: 5,
    target: { kind: "perfects", count: 40, text: "Land 40 Perfects" },
    sections: [
      { name: "Intro", chords: "15", lead: [REST, REST], energy: 1, tip: "Tap a pad when its note lands on the ring" },
      { name: "Verse", chords: "1564", lead: ["1...3...5...3...", "2...5...2.......", "6...5...3...1...", "4...3...1-------"], energy: 1 },
      { name: "Verse", chords: "1645", lead: ["1...3...5...8...", "6...5...3.......", "4...6...5...3...", "2...3...1-------"], energy: 2, tip: "Long note? Keep holding to the end" },
      { name: "Chorus", chords: "15641564", lead: [...firstLapChorus, "5...5.6.8...6...", "5...3...2-------", "6...6.5.3.5.6...", "8-------8......."], energy: 3 },
      { name: "Glide", chords: "6415", lead: ["1-------3-------", "4-------1-------", "3-------5-------", "2...3...5...8..."], energy: 0, tip: "Long, smooth glides" },
      { name: "Finale", chords: "15641", lead: [...firstLapChorus, "8..............."], energy: 3, tip: "Last chorus. Big finish!" },
    ],
  },
  {
    id: "r1-2",
    venue: 1,
    name: "Warm-Up Bounce",
    about: "Bouncy beat. Two pads together make a big jump.",
    bpm: 108,
    root: 69,
    scale: MINOR,
    par: 1550,
    drain: 6,
    target: { kind: "combo", count: 50, text: "Reach a 50 combo" },
    sections: [
      { name: "Intro", chords: "16", lead: [REST, REST], energy: 1 },
      { name: "Verse", chords: "16471647", lead: ["1..1..3.5...3...", "4..4..3.1.......", "1..1..3.5...8...", "7...5...7-------", "1..1..3.5...3...", "4..4..3.1...3...", "6...5...4...3...", "2...3...1-------"], energy: 2 },
      { name: "Build", chords: "1177", lead: ["A.......C.......", "A.......C.......", "A...C...A...C...", "E...H...E-------"], energy: 1, tip: "Joined notes: press both pads for a big jump" },
      { name: "Chorus", chords: "16371637", lead: [...bounceHook, "8...7.5.3...5...", "6...5.3.H.......", "4...5...6...7...", "H-------A......."], energy: 3 },
      { name: "Glide", chords: "4163", lead: ["1-------5..5..5.", "3-------6..6..5.", "1-------5..5..8.", "7...5...E......."], energy: 0 },
      { name: "Finale", chords: "163716371", lead: [...bounceHook, ...bounceHook.slice(0, 3), "2.3.5.7.H.......", "A..............."], energy: 3, tip: "Finale! Save Fever for this" },
    ],
  },
  {
    id: "r1-3",
    venue: 1,
    name: "Coach’s Call",
    about: "Watch the coach’s moves, then copy them from memory.",
    bpm: 120,
    root: 67,
    scale: MAJOR,
    par: 1700,
    drain: 7,
    target: { kind: "coach", count: 28, text: "Copy all 28 coach moves" },
    sections: [
      { name: "Intro", chords: "14", lead: [REST, REST], energy: 1 },
      { name: "Verse", chords: "1465", lead: ["1.3.5...1.3.5...", "6.5.3...5.......", "1.3.5...6.5.3...", "2.3.2...1-------"], energy: 2, tip: "Coming up: watch the coach, then copy" },
      { name: "Coach", chords: "1144", lead: ["1...3...5...3...", "5...1...8...1..."], energy: 1, coach: true },
      { name: "Chorus", chords: "15641564", lead: [...callHook, "5.6.8.6.5.3.5...", "6...C...A.......", "4...5...6...8...", "2...3...1-------"], energy: 3 },
      { name: "Coach", chords: "6644", lead: ["1.3.5...8...3...", "8...5.5.3...1..."], energy: 1, coach: true, tip: "Coach again. This one is quicker" },
      { name: "Glide", chords: "4156", lead: ["1-------3-------", "5-------3...1...", "2-------5-------", "6...5...3...2..."], energy: 0 },
      { name: "Coach", chords: "4455", lead: ["1.3.5...8...5...", "8.5.3...1...8..."], energy: 1, coach: true, tip: "Final test. Watch closely" },
      { name: "Finale", chords: "156415641", lead: [...callHook, ...callHook, "A..............."], energy: 3, tip: "Show them how it’s done!" },
    ],
  },
  {
    id: "r2-1",
    venue: 2,
    name: "Beach Road",
    about: "A rolling sea-breeze groove with long, linked holds.",
    bpm: 112,
    root: 74,
    scale: MAJOR,
    par: 1950,
    drain: 7,
    target: { kind: "holds", count: 18, text: "Hold 18 long notes to the end" },
    sections: [
      { name: "Intro", chords: "14", lead: [REST, REST], energy: 1 },
      { name: "Verse", chords: "14151465", lead: ["1..3..5.6..5..3.", "4..6..5.3.......", "1..3..5.6..5..8.", "7..5..2-------..", "1..3..5.6..5..3.", "4..6..5.3...5...", "6..5..3.4..3..2.", "1-------5......."], energy: 2, tip: "This one leans off the beat. Listen for the tune" },
      { name: "Chorus", chords: "15641564", lead: [...beachHook, "8..6..5.6...5...", "3..5..6.A.......", "6..5..3.5...8...", "8-------C......."], energy: 3 },
      { name: "Cruise", chords: "6415", lead: ["3-----5-----6---", "4-----6-----8---", "5-----3-----1---", "2---3---5---8---"], energy: 0, tip: "Slide from one hold straight into the next" },
      { name: "Verse", chords: "1465", lead: ["1.3.5.6.5..3..1.", "4.6.8.6.5-------", "1.3.5.6.8..6..5.", "2..3..5.E......."], energy: 2 },
      { name: "Finale", chords: "156415641", lead: [...beachHook, "8..6..5.6...5...", "3..5..6.5-------", "6..5..3.5...8...", "C...E...H-------", "A..............."], energy: 3, tip: "Last chorus. Fever time!" },
    ],
  },
  {
    id: "r2-2",
    venue: 2,
    name: "Night Market",
    about: "Quick three-note rolls through a busy street.",
    bpm: 126,
    root: 69,
    scale: HARMONIC,
    par: 2100,
    drain: 7,
    target: { kind: "fevers", count: 3, text: "Fire Fever 3 times" },
    sections: [
      { name: "Intro", chords: "15", lead: [REST, REST], energy: 1 },
      { name: "Verse", chords: "14151451", lead: ["1.3.1.5...3.1...", "4.3.1.3...5.....", "1.3.1.5...6.5...", "7...8...5-------", "1.3.1.5...3.1...", "4.3.1.3...5...8.", "7.5.3.5.4.3.1...", "2...7...1-------"], energy: 2, tip: "Next: rolls. Three pads in a row, left to right" },
      { name: "Build", chords: "4455", lead: ["135.....135.....", "135.....135.8...", "531.....531.....", "531.531.E......."], energy: 1 },
      { name: "Chorus", chords: "16451645", lead: marketHook, energy: 3 },
      { name: "Glide", chords: "6451", lead: ["1-------5..3..1.", "3-------6..5..3.", "5-------7..5..2.", "8-------A......."], energy: 0 },
      { name: "Build", chords: "4455", lead: ["135.8...135.8...", "135.8...531.1...", "531.....135.....", "135.531.H......."], energy: 2, tip: "Rolls again, both ways" },
      { name: "Finale", chords: "164516451", lead: [...marketHook, "A..............."], energy: 3 },
    ],
  },
  {
    id: "r2-3",
    venue: 2,
    name: "City Lights",
    about: "Big jumps, and a coach who asks for more.",
    bpm: 132,
    root: 67,
    scale: MAJOR,
    par: 2150,
    drain: 7,
    target: { kind: "combo", count: 120, text: "Reach a 120 combo" },
    sections: [
      { name: "Intro", chords: "64", lead: [REST, REST], energy: 1 },
      { name: "Verse", chords: "64156415", lead: ["3.3.5.6...5.3...", "4.6.5.3...1.....", "1.3.5.8...6.5...", "5...2...5-------", "3.3.5.6...5.3...", "4.6.5.3...1.3.5.", "8.6.5.3.1.3.5...", "B...E...8-------"], energy: 2 },
      { name: "Coach", chords: "6644", lead: ["3.5.6...1...8...", "1.3.5.3...8.1..."], energy: 1, coach: true, tip: "The coach is here. Longer phrases now" },
      { name: "Chorus", chords: "64156415", lead: cityHook, energy: 3 },
      { name: "Coach", chords: "4455", lead: ["8.6.3...5.5.1...", "1.5.3.8...3.1.5."], energy: 1, coach: true, tip: "Seven moves in the last one. Focus" },
      { name: "Glide", chords: "6415", lead: ["3-------1...3...", "4-------6...8...", "5-------3.5.3.1.", "2---3---5---8---"], energy: 0 },
      { name: "Build", chords: "4455", lead: ["A...C...A...C...", "A...C...E...H...", "135.8...135.8...", "A.C.A.C.H......."], energy: 2 },
      { name: "Finale", chords: "641564156", lead: [...cityHook, "A..............."], energy: 3, tip: "The whole city is watching!" },
    ],
  },
  {
    id: "r3-1",
    venue: 3,
    name: "Short Program",
    about: "Slow, tense holds that break into fast runs.",
    bpm: 124,
    root: 71,
    scale: HARMONIC,
    par: 2400,
    drain: 8,
    target: { kind: "perfects", count: 100, text: "Land 100 Perfects" },
    sections: [
      { name: "Intro", chords: "11", lead: [REST, REST], energy: 0, tip: "Three judges will score every part" },
      { name: "Opening", chords: "14651465", lead: ["1-------3.4.5...", "6-------5.4.3...", "4-------6.5.3...", "5---7---8-------", "1-----3.5...8...", "7.8.7.5.3.......", "6.5.4.3.2.3.5...", "A...E...A-------"], energy: 1 },
      { name: "Theme", chords: "16451645", lead: programHook, energy: 3 },
      { name: "Spiral", chords: "4165", lead: ["6-----5-----3---", "8-----6-----5---", "3-----5-----8---", "7-----5-----2---"], energy: 0, tip: "Hold steady. No wobbling" },
      { name: "Footwork", chords: "11445577", lead: ["1.3.5.3.1.3.5.3.", "1.3.5.8.5.3.1...", "4.6.8.6.4.6.8.6.", "6.5.4.3.1.......", "135.531.135.531.", "135.8...531.1...", "A...C...E...H...", "E.H.E.H.A......."], energy: 2, tip: "Footwork section. Keep it even" },
      { name: "Finale", chords: "164516451", lead: [...programHook, "A..............."], energy: 3 },
    ],
  },
  {
    id: "r3-2",
    venue: 3,
    name: "Judges’ Choice",
    about: "The hardest phrases the coach has ever shown.",
    bpm: 134,
    root: 69,
    scale: MINOR,
    par: 2600,
    drain: 8,
    target: { kind: "coach", count: 47, text: "Copy all 47 coach moves" },
    sections: [
      { name: "Intro", chords: "16", lead: [REST, REST], energy: 1 },
      { name: "Verse", chords: "1637", lead: ["1.1.3.5...8.5...", "6.5.3.5...3.....", "3.5.3.1...5.8...", "7.5.7...5-------"], energy: 2 },
      { name: "Coach", chords: "1166", lead: ["1.3.5.8...5.1...", "8...3.1.8...5..."], energy: 1, coach: true },
      { name: "Chorus", chords: "16371637", lead: choiceHook, energy: 3 },
      { name: "Coach", chords: "4477", lead: ["1.5.1.8...3.8...", "5.3.8...1.3.5..."], energy: 1, coach: true, tip: "Coach again. Say the moves out loud" },
      { name: "Glide", chords: "6473", lead: ["3-------5...8...", "6-------5...3...", "7-------5...2...", "5---3---1---5---"], energy: 0 },
      { name: "Coach", chords: "4455", lead: ["8.5.3.1...8.1...", "3.3.8.1...5.3..."], energy: 1, coach: true },
      { name: "Coach", chords: "6677", lead: ["1.8.1.8...3.5...", "5.1.3.8...1.5..."], energy: 2, coach: true, tip: "The final phrases. Trust your memory" },
      { name: "Finale", chords: "163716371", lead: [...choiceHook, "A..............."], energy: 3 },
    ],
  },
  {
    id: "r3-3",
    venue: 3,
    name: "Podium Finish",
    about: "Everything you have learned, at full speed.",
    bpm: 144,
    root: 72,
    scale: MAJOR,
    par: 2650,
    drain: 9,
    target: { kind: "combo", count: 180, text: "Reach a 180 combo" },
    sections: [
      { name: "Intro", chords: "15", lead: [REST, REST], energy: 1, tip: "The final. Everything counts" },
      { name: "Verse", chords: "15641564", lead: ["1.3.5.3.1.3.5...", "5.6.8.6.5...2...", "6.5.3.5.6.5.3...", "4.3.1.3.5-------", "1.3.5.3.1.3.5...", "5.6.8.6.5...8...", "8.6.5.3.6.5.3.1.", "A...C...H-------"], energy: 2 },
      { name: "Chorus", chords: "15641564", lead: podiumHook, energy: 3 },
      { name: "Coach", chords: "6644", lead: ["1.3.5.8...3.5...", "8.5.1...3.8.1..."], energy: 1, coach: true, tip: "One last call from the coach" },
      { name: "Spiral", chords: "6415", lead: ["1-----3-----5---", "4-----6-----8---", "3-----5-----8---", "C-------H-------"], energy: 0 },
      { name: "Build", chords: "44556677", lead: ["1...3...1...3...", "1.3.1.3.5...8...", "A...C...A...C...", "A...C...E...H...", "1.3.5.8.1.3.5.8.", "8.5.3.1.8.5.3.1.", "A.C.A.C.A.C.A.C.", "E.......H......."], energy: 2, tip: "Here it comes…" },
      { name: "Finale", chords: "1564156415641", lead: [...podiumHook, ...podiumHook.slice(0, 3), "C.E.H.E.H.......", "A..............."], energy: 3, tip: "For the podium!" },
    ],
  },
];

export interface Note {
  id: number;
  time: number;
  lane: Lane;
  /** Seconds to hold, or 0 for a tap. */
  hold: number;
  /** The other half of a double. */
  pair?: Lane;
  /** Shown as "?" because the coach has already played it. */
  memory: boolean;
  midi: number;
}

export interface Demo {
  time: number;
  lane: Lane;
  midi: number;
}

/** One call and response with the coach. */
export interface Coach {
  start: number;
  turn: number;
  end: number;
  demos: Demo[];
}

export interface Bar {
  time: number;
  /** MIDI note of the chord root, one octave under the lead. */
  root: number;
  /** Chord notes above the root. */
  chord: number[];
  energy: Section["energy"];
}

export interface Chart {
  beat: number;
  duration: number;
  notes: Note[];
  coaches: Coach[];
  bars: Bar[];
  tips: { time: number; text: string }[];
  /** Parts of the song with something to play. */
  parts: { start: number; end: number }[];
}

export function buildChart(song: Song): Chart {
  const beat = 60 / song.bpm;
  const step = beat / 4;
  const barLength = beat * 4;
  const notes: Note[] = [];
  const coaches: Coach[] = [];
  const bars: Bar[] = [];
  const tips: Chart["tips"] = [];
  const parts: Chart["parts"] = [];

  const laneFor = (scaleStep: number) => {
    const lane = scaleStep <= 2 ? 0 : scaleStep <= 4 ? 1 : scaleStep <= 5 ? 2 : 3;
    return (song.mirror ? 3 - lane : lane) as Lane;
  };
  const pitch = (scaleStep: number) =>
    song.scale[(scaleStep - 1) % 7] + 12 * Math.floor((scaleStep - 1) / 7);

  const read = (text: string, start: number) => {
    const found: { time: number; step: number; hold: number; double: boolean }[] = [];
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === "." || char === "-") continue;
      let end = i + 1;
      while (text[end] === "-") end++;
      const double = char >= "A";
      found.push({
        time: start + i * step,
        step: double ? char.charCodeAt(0) - 64 : Number(char),
        // Let go one step early, so there is time to reach the next note.
        hold: end - i > 2 ? (end - i - 1) * step : 0,
        double,
      });
    }
    return found;
  };

  const add = (text: string, start: number, memory: boolean) => {
    for (const { time, step: scaleStep, hold, double } of read(text, start)) {
      const lane = laneFor(scaleStep);
      const other = ((lane + 2) % 4) as Lane;
      const midi = song.root + pitch(scaleStep);
      const base = { time, hold, memory };
      notes.push({ ...base, id: notes.length, lane, midi, pair: double ? other : undefined });
      if (double) notes.push({ ...base, id: notes.length, lane: other, midi: midi - 5, pair: lane });
    }
  };

  let bar = 0;
  for (const section of song.sections) {
    const start = bar * barLength;
    if (section.tip) tips.push({ time: Math.max(0, start - barLength / 2), text: section.tip });
    let at = start;
    for (const text of section.lead) {
      const length = (text.length / 16) * barLength;
      if (!section.coach) {
        add(text, at, false);
        at += length;
        continue;
      }
      const call = at;
      at += length * 2;
      coaches.push({
        start: call,
        turn: call + length,
        end: at,
        demos: read(text, call).map((n) => ({
          time: n.time,
          lane: laneFor(n.step),
          midi: song.root + pitch(n.step),
        })),
      });
      add(text, call + length, true);
    }
    for (const degree of section.chords) {
      const d = Number(degree);
      bars.push({
        time: bar * barLength,
        root: song.root - 24 + pitch(d),
        chord: [0, 2, 4].map((skip) => song.root - 12 + pitch(d + skip)),
        energy: section.energy,
      });
      bar++;
    }
    if (section.lead.some((text) => text !== REST)) parts.push({ start, end: bar * barLength });
  }

  return { beat, duration: bar * barLength, notes, coaches, bars, tips, parts };
}
