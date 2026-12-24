import { inFever, type Quality, type Show, type ShowEvent } from "./engine";
import type { Lane } from "./songs";

export const LANES = [
  { name: "Glide", key: "A", color: "#ff6f86" },
  { name: "Spin", key: "S", color: "#ffb52e" },
  { name: "Jump", key: "D", color: "#3fc1ff" },
  { name: "Pose", key: "F", color: "#b592ff" },
] as const;

const GOLD = "#ffd34d";
const CELL = 320;
/** Where the skate touches the floor in each frame of the turn, so she stays over her shadow. */
const FOOT = [
  166, 170, 174, 177, 180, 182, 183, 184, 183, 181, 178, 174, 172, 171, 166, 166, 166, 167,
  166, 164, 159, 156, 152, 148, 144, 142, 140, 139, 140, 142, 144, 148, 151, 155, 159, 162,
];
const FLOOR = 293;
/** Height of the score row, which the skater stays under. */
const HUD = 66;
/** Seconds a note is visible before it lands. */
const TRAVEL = 1.75;
/** Perspective strength: how much smaller the far end of the track is. */
const DEPTH = 5;

interface Look {
  sky: [string, string, string];
  floor: [string, string, string];
  crowd: [string, string, string];
  haze: string;
  rail: string;
  decor: "bulbs" | "city" | "arena";
}

/** One look per venue: evening practice, downtown at night, floodlit arena. */
const LOOKS: Look[] = [
  {
    sky: ["#071d22", "#13474a", "#2f7a6c"],
    floor: ["#2a6b60", "#174a45", "#08211f"],
    crowd: ["#1c4a43", "#123630", "#0a2521"],
    haze: "#ffd58a",
    rail: "#ffc93c",
    decor: "bulbs",
  },
  {
    sky: ["#120a2e", "#43195c", "#c1465f"],
    floor: ["#5a2a63", "#331a4c", "#140b28"],
    crowd: ["#48205a", "#2d1442", "#190b2b"],
    haze: "#ff9a5c",
    rail: "#ff6f86",
    decor: "city",
  },
  {
    sky: ["#04091c", "#0d2350", "#1f4d8c"],
    floor: ["#5f8fc9", "#28549a", "#0a1c40"],
    crowd: ["#1d3f78", "#122a57", "#0a1a3a"],
    haze: "#cfe6ff",
    rail: "#ffffff",
    decor: "arena",
  },
];

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  span: number;
  size: number;
  color: string;
  /** Paper falls slowly and flips; sparks do not. */
  paper: boolean;
}

interface Verdict {
  text: string;
  color: string;
  age: number;
}

interface Layout {
  w: number;
  h: number;
  dpr: number;
  cx: number;
  /** Where the track vanishes, which is also the back of the rink floor. */
  horizon: number;
  hitY: number;
  /** Track width at the hit line. */
  track: number;
  skaterY: number;
  skater: number;
  pad: number;
}

function layoutFor(w: number, h: number, dpr: number): Layout {
  const horizon = h * (h > w ? 0.36 : 0.41);
  const hitY = h - Math.max(84, Math.min(132, h * 0.145));
  const track = Math.min(w * 0.97, 700, h * 1.15);
  const skaterY = horizon + (hitY - horizon) * 0.13;
  return {
    w,
    h,
    dpr,
    cx: w / 2,
    horizon,
    hitY,
    track,
    skaterY,
    skater: Math.min((skaterY - HUD) / 1.12, w * 0.86),
    pad: Math.min(track / 4.7, 104) / 2,
  };
}

/** Size on screen of something `ahead` seconds away: 1 at the hit line. */
const scaleAt = (ahead: number) => 1 / (1 + Math.max(-0.12, ahead / TRAVEL) * DEPTH);

/** Which pad is under a touch, anywhere across the width of the track. */
export function laneAt(x: number, w: number, h: number): Lane {
  const { cx, track } = layoutFor(w, h, 1);
  return Math.max(0, Math.min(3, Math.floor(((x - cx) / track + 0.5) * 4))) as Lane;
}

function glyph(c: CanvasRenderingContext2D, lane: Lane, r: number) {
  c.beginPath();
  if (lane === 0) {
    for (const y of [-0.3, 0.3]) {
      c.moveTo(-r, y * r);
      c.bezierCurveTo(-r * 0.4, (y - 0.7) * r, r * 0.4, (y + 0.7) * r, r, y * r);
    }
    c.stroke();
  } else if (lane === 1) {
    c.arc(0, 0, r * 0.75, -0.4, Math.PI * 1.55);
    c.stroke();
    c.beginPath();
    c.moveTo(r * 0.35, -r * 1.15);
    c.lineTo(r * 0.55, -r * 0.35);
    c.lineTo(-r * 0.3, -r * 0.45);
    c.fill();
  } else if (lane === 2) {
    c.moveTo(0, -r);
    c.lineTo(r * 0.95, r * 0.15);
    c.lineTo(r * 0.35, r * 0.15);
    c.lineTo(r * 0.35, r * 0.9);
    c.lineTo(-r * 0.35, r * 0.9);
    c.lineTo(-r * 0.35, r * 0.15);
    c.lineTo(-r * 0.95, r * 0.15);
    c.closePath();
    c.fill();
  } else {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const d = i % 2 ? r * 0.45 : r * 1.05;
      c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    c.closePath();
    c.fill();
  }
}

function sheet(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const c = canvas.getContext("2d");
  if (c) draw(c);
  return canvas;
}

/** A glowing disc with its move drawn on it. Drawn once, then stamped. */
function noteSprite(color: string, lane: Lane | null) {
  return sheet(192, 192, (c) => {
    c.translate(96, 96);
    const glow = c.createRadialGradient(0, 0, 40, 0, 0, 94);
    glow.addColorStop(0, `${color}b0`);
    glow.addColorStop(1, `${color}00`);
    c.fillStyle = glow;
    c.fillRect(-96, -96, 192, 192);
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(0, 0, 64, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = color;
    c.beginPath();
    c.arc(0, 0, 55, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = c.strokeStyle = "#1b1220";
    c.lineWidth = 10;
    c.lineCap = "round";
    if (lane !== null) glyph(c, lane, 27);
  });
}

/** Rows of spectators, drawn once per size. */
function crowdRow(w: number, height: number, tone: string, seed: number) {
  return sheet(w, height, (c) => {
    c.fillStyle = tone;
    const gap = height * 0.62;
    for (let x = -gap + (seed * gap) / 2, i = seed; x < w + gap; x += gap, i++) {
      const wobble = Math.sin(i * 12.9 + seed * 7);
      const head = height * (0.17 + 0.03 * wobble);
      const y = height * (0.42 + 0.09 * Math.sin(i * 5.3 + seed));
      c.beginPath();
      c.arc(x, y, head, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(x, y + head * 2.6, head * 1.7, head * 1.9, 0, 0, Math.PI * 2);
      c.fill();
      if (i % 4 === 0) {
        c.lineWidth = head * 0.55;
        c.lineCap = "round";
        c.strokeStyle = tone;
        c.beginPath();
        c.moveTo(x - head * 1.2, y + head * 1.8);
        c.lineTo(x - head * 1.7, y - head * 1.3);
        c.moveTo(x + head * 1.2, y + head * 1.8);
        c.lineTo(x + head * 1.7, y - head * 1.5);
        c.stroke();
      }
    }
  });
}

/** Downtown rooftops with lit windows, standing behind the crowd. */
function drawSkyline(c: CanvasRenderingContext2D, w: number, ground: number, h: number) {
  const rnd = (n: number) => Math.abs(Math.sin(n * 91.7) * 4375.5) % 1;
  for (const [layer, tone, glow] of [[0, "#5d2468", "#ffb37a55"], [1, "#2a1242", "#ffd58acc"]] as const) {
    let x = -20;
    for (let i = layer * 50; x < w + 20; i++) {
      const bw = 38 + rnd(i) * 58;
      const bh = h * (layer ? 0.13 + rnd(i + 9) * 0.13 : 0.2 + rnd(i + 9) * 0.14);
      c.fillStyle = tone;
      c.fillRect(x, ground - bh, bw, bh);
      if (rnd(i + 4) > 0.6) c.fillRect(x + bw / 2 - 1.5, ground - bh - 20, 3, 20);
      c.fillStyle = glow;
      for (let wy = ground - bh + 9; wy < ground - 20; wy += 13) {
        for (let wx = x + 7; wx < x + bw - 9; wx += 11) {
          if (rnd(wx * 3.1 + wy * 7.7) > 0.52) c.fillRect(wx, wy, 5, 6);
        }
      }
      x += bw + 3;
    }
  }
}

/** Upper tiers of a full arena: thousands of faces as dots. */
function drawTiers(c: CanvasRenderingContext2D, w: number, ground: number, h: number) {
  for (let tier = 0; tier < 2; tier++) {
    const top = ground - h * (0.31 - tier * 0.12);
    const deep = h * 0.095;
    c.fillStyle = tier ? "#112c5c" : "#0c2149";
    c.beginPath();
    c.moveTo(0, top - h * 0.035);
    c.quadraticCurveTo(w / 2, top + h * 0.045, w, top - h * 0.035);
    c.lineTo(w, top + deep);
    c.quadraticCurveTo(w / 2, top + deep + h * 0.05, 0, top + deep);
    c.fill();
    const tones = ["#6f97d6", "#a9c4ee", "#ffb7a5", "#ffe0a0", "#4d74b8"];
    for (let i = 0; i < w * 0.8; i++) {
      const x = ((i * 0.618034) % 1) * w;
      const bend = 4 * (x / w) * (1 - x / w);
      const y = top - h * 0.03 + bend * h * 0.04 + 7 + ((i * 0.7548) % 1) * (deep - 8);
      c.globalAlpha = 0.3 + ((i * 0.37) % 1) * 0.4;
      c.fillStyle = tones[i % tones.length];
      c.fillRect(x, y, 2.6, 2.6);
    }
    c.globalAlpha = 1;
  }
}

/** Everything on the rink. It reads the show and never changes it. */
export class RinkStage {
  private canvas: HTMLCanvasElement;
  private c: CanvasRenderingContext2D | null;
  private sprite: HTMLImageElement;
  private calm: boolean;
  private look: Look;
  private at: Layout | null = null;
  private backdrop: HTMLCanvasElement | null = null;
  private rows: HTMLCanvasElement[] = [];
  private discs = LANES.map((l, i) => noteSprite(l.color, i as Lane));
  private goldDiscs = LANES.map((_, i) => noteSprite(GOLD, i as Lane));
  private sparks: Spark[] = [];
  private rings: { age: number; color: string; big: boolean }[] = [];
  private verdict: Verdict | null = null;
  private pop = 0;
  private shake = 0;
  private flash = 0;
  private lit = [0, 0, 0, 0];
  private warm = 0;
  private tint: string = LANES[0].color;

  /** The skater: a frame of the turn, easing from where it is to where the move ends. */
  private frame = 0;
  private from = 0;
  private to = 0;
  private side = 1;
  private x = 0;
  private xFrom = 0;
  private xTo = 0;
  private move: Lane | "big" | null = null;
  private moveAge = 0;
  private moveLength = 0.45;
  private stumble = 0;
  /** Shrinks her to make room for the coach's panel. */
  private room = 1;
  private trail: { x: number; y: number; frame: number }[] = [];

  constructor(canvas: HTMLCanvasElement, sprite: HTMLImageElement, calm: boolean, venue: number) {
    this.canvas = canvas;
    this.c = canvas.getContext("2d");
    this.sprite = sprite;
    this.calm = calm;
    this.look = LOOKS[venue - 1];
  }

  resize(w: number, h: number) {
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    const at = layoutFor(w, h, dpr);
    this.at = at;
    const { look } = this;
    const tall = Math.max(46, h * 0.1);
    this.rows = look.crowd.map((tone, i) =>
      crowdRow(w * dpr, tall * (1 + i * 0.22) * dpr, tone, i),
    );
    this.backdrop = sheet(w * dpr, h * dpr, (c) => {
      c.scale(dpr, dpr);
      const sky = c.createLinearGradient(0, 0, 0, at.horizon);
      sky.addColorStop(0, look.sky[0]);
      sky.addColorStop(0.6, look.sky[1]);
      sky.addColorStop(1, look.sky[2]);
      c.fillStyle = sky;
      c.fillRect(0, 0, w, at.horizon + 1);
      if (look.decor === "city") drawSkyline(c, w, at.horizon, h);
      if (look.decor === "arena") drawTiers(c, w, at.horizon, h);
      const floor = c.createLinearGradient(0, at.horizon, 0, h);
      floor.addColorStop(0, look.floor[0]);
      floor.addColorStop(0.35, look.floor[1]);
      floor.addColorStop(1, look.floor[2]);
      c.fillStyle = floor;
      c.fillRect(0, at.horizon, w, h - at.horizon);
      // Rink markings, flattened into the floor.
      c.strokeStyle = "#ffffff1f";
      c.lineWidth = 3;
      for (const [rx, ry] of [[0.24, 0.05], [0.42, 0.13], [0.7, 0.3]]) {
        c.beginPath();
        c.ellipse(at.cx, at.skaterY + h * ry * 0.35, Math.max(w, h) * rx, h * ry, 0, 0, Math.PI * 2);
        c.save();
        c.beginPath();
        c.rect(0, at.horizon, w, h);
        c.clip();
        c.beginPath();
        c.ellipse(at.cx, at.skaterY + h * ry * 0.35, Math.max(w, h) * rx, h * ry, 0, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    });
  }

  setLit(lane: Lane, on: boolean) {
    if (on) this.lit[lane] = 1;
  }

  /** React to what just happened in the show. */
  react(event: ShowEvent, show: Show) {
    const { at } = this;
    if (!at) return;
    if (event.type === "hit") {
      const { note, quality, early } = event;
      const { color } = LANES[note.lane];
      const words: Record<Quality, string> = {
        perfect: "Perfect!",
        great: early ? "Great · early" : "Great · late",
        good: early ? "Early" : "Late",
      };
      this.verdict = { text: words[quality], color: quality === "perfect" ? GOLD : quality === "great" ? "#8df5d0" : "#d9e6e2", age: 0 };
      this.pop = 1;
      this.warm = 1;
      this.tint = color;
      this.lit[note.lane] = 1.25;
      this.burst(this.laneX(note.lane, 1), at.hitY, inFever(show) ? GOLD : color, quality === "perfect" ? 16 : 8);
      this.perform(note.pair !== undefined ? "big" : note.lane, note.hold);
    } else if (event.type === "demo") {
      this.tint = LANES[event.lane].color;
      this.lit[event.lane] = 1.25;
      this.perform(event.lane, 0);
    } else if (event.type === "miss" || event.type === "wrong") {
      this.verdict = {
        text: event.type === "wrong" ? `It was ${LANES[event.note.lane].name}` : "Miss",
        color: "#ff9b8f",
        age: 0,
      };
      this.stumble = 1;
      this.shake = this.calm ? 0 : 7;
    } else if (event.type === "held") {
      this.burst(this.laneX(event.note.lane, 1), at.hitY, LANES[event.note.lane].color, 12);
    } else if (event.type === "fever") {
      this.flash = this.calm ? 0 : 1;
      this.rings.push({ age: 0, color: GOLD, big: true });
      this.confetti(50);
    } else if (event.type === "milestone") {
      this.rings.push({ age: 0, color: "#fff", big: true });
      if (event.combo >= 25) this.confetti(30);
    } else if (event.type === "judged") {
      if (event.marks[1] >= 9.5) this.confetti(24);
    } else if (event.type === "coached") {
      this.confetti(40);
    }
  }

  /** The closing shower. */
  celebrate() {
    this.confetti(this.calm ? 30 : 150);
    this.perform("big", 0);
  }

  private perform(move: Lane | "big", hold: number) {
    this.move = move;
    this.moveAge = 0;
    this.from = this.frame;
    this.xFrom = this.x;
    this.moveLength = Math.max(hold, move === "big" ? 0.62 : 0.42);
    const forward = (target: number) => {
      const gap = (((target - this.frame) % 36) + 36) % 36;
      return this.frame + gap;
    };
    if (move === 0) {
      this.side = -this.side;
      this.to = this.frame % 36 < 18 ? this.frame - (this.frame % 36) : forward(36);
      this.xTo = this.side * 0.3;
    } else if (move === 3) {
      // Arms wide, free leg low: the finish of a turn.
      this.to = forward(29);
      if (this.to - this.frame < 3) this.to += 36;
      this.xTo = this.x * 0.5;
    } else {
      const turns = move === "big" ? 2 : hold ? Math.max(1, Math.round(hold * 2.2)) : 1;
      this.to = forward(0) + 36 * turns;
      this.xTo = this.x * (move === 1 ? 0.7 : 0.3);
    }
    this.rings.push({ age: 0, color: move === "big" ? GOLD : LANES[move].color, big: move === "big" });
  }

  private laneX(lane: number, scale: number) {
    const { cx, track } = this.at!;
    return cx + ((lane + 0.5) / 4 - 0.5) * track * scale;
  }

  private rowY(scale: number) {
    const { horizon, hitY } = this.at!;
    return horizon + (hitY - horizon) * scale;
  }

  private burst(x: number, y: number, color: string, count: number) {
    if (this.sparks.length > 260) return;
    for (let i = 0; i < (this.calm ? count / 3 : count); i++) {
      const a = -Math.PI * (0.1 + 0.8 * Math.random());
      const v = 160 + Math.random() * 330;
      const span = 0.35 + Math.random() * 0.3;
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: span, span, size: 2.5 + Math.random() * 4, color, paper: false });
    }
  }

  private confetti(count: number) {
    const { w, h } = this.at!;
    if (this.sparks.length > 260) return;
    for (let i = 0; i < count; i++) {
      const left = i % 2 === 0;
      const span = 1.8 + Math.random() * 1.4;
      this.sparks.push({
        x: left ? -8 : w + 8,
        y: h * (0.25 + Math.random() * 0.3),
        vx: (left ? 1 : -1) * (120 + Math.random() * w * 0.65),
        vy: -140 - Math.random() * 300,
        life: span,
        span,
        size: 5 + Math.random() * 5,
        color: i % 5 === 4 ? "#fff" : i % 5 === 3 ? GOLD : LANES[i % 4].color,
        paper: true,
      });
    }
  }

  draw(show: Show, clock: number, dt: number, down: boolean[]) {
    const { c, at, backdrop } = this;
    if (!c || !at || !backdrop) return;
    const { w, h, dpr, skaterY, skater } = at;
    const fever = inFever(show);
    const beats = clock / show.chart.beat;
    const pulse = Math.max(0, 1 - (((beats % 1) + 1) % 1) * 2.4);

    this.warm = Math.max(0, this.warm - dt * 1.2);
    this.pop = Math.max(0, this.pop - dt * 6);
    this.shake = Math.max(0, this.shake - dt * 30);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.stumble = Math.max(0, this.stumble - dt * 3);
    this.lit = this.lit.map((v, i) => (down[i] ? Math.max(v, 0.75) : Math.max(0, v - dt * 5)));

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(backdrop, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.shake) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

    this.drawLights(c, clock, beats, pulse, fever);
    this.drawCrowd(c, show, beats, pulse);
    this.drawFloor(c, pulse, fever, dt);
    this.drawTrack(c, show, clock, beats, fever);
    const coached = show.chart.coaches.some((p) => clock > p.start - 0.4 && clock < p.end + 0.3);
    const room = coached ? Math.min(1, (skaterY - 160) / skater) : 1;
    this.room += (room - this.room) * Math.min(1, dt * 7);
    this.drawSkater(c, clock, dt, fever, pulse);
    this.drawVerdict(c, show, dt);
    this.drawNotes(c, show, clock, fever);
    this.drawPads(c, pulse, down);
    this.drawSparks(c, dt);

    if (fever) {
      const edge = c.createRadialGradient(at.cx, h * 0.5, Math.min(w, h) * 0.45, at.cx, h * 0.5, Math.max(w, h) * 0.75);
      edge.addColorStop(0, "#ffb80000");
      edge.addColorStop(1, `rgba(255, 176, 20, ${0.3 + pulse * 0.14})`);
      c.fillStyle = edge;
      c.fillRect(0, 0, w, h);
    } else if (show.crowd < 30 && show.status === "playing") {
      const edge = c.createRadialGradient(at.cx, h * 0.5, Math.min(w, h) * 0.4, at.cx, h * 0.5, Math.max(w, h) * 0.75);
      edge.addColorStop(0, "#ff303000");
      edge.addColorStop(1, `rgba(200, 30, 40, ${0.28 + (this.calm ? 0 : pulse * 0.16)})`);
      c.fillStyle = edge;
      c.fillRect(0, 0, w, h);
    }
    if (this.flash) {
      c.fillStyle = `rgba(255, 233, 160, ${this.flash * 0.45})`;
      c.fillRect(0, 0, w, h);
    }
    if (show.status === "failed") {
      c.fillStyle = "#04100fa8";
      c.fillRect(0, 0, w, h);
    }
  }

  private drawLights(c: CanvasRenderingContext2D, clock: number, beats: number, pulse: number, fever: boolean) {
    const { w, h, cx, horizon, skaterY, skater } = this.at!;
    c.save();
    c.globalCompositeOperation = "lighter";
    if (fever) {
      // Rays behind the skater.
      const y = skaterY - skater * 0.45;
      c.fillStyle = "#ffb92a";
      c.globalAlpha = 0.2 + pulse * 0.09;
      const spin = this.calm ? 0 : clock * 0.35;
      c.save();
      c.beginPath();
      c.rect(0, 0, w, horizon);
      c.clip();
      for (let i = 0; i < 12; i++) {
        const a = spin + (i * Math.PI) / 6;
        c.beginPath();
        c.moveTo(cx, y);
        c.lineTo(cx + Math.cos(a) * h, y + Math.sin(a) * h);
        c.lineTo(cx + Math.cos(a + 0.22) * h, y + Math.sin(a + 0.22) * h);
        c.fill();
      }
      c.restore();
    }
    // Spotlights follow the skater and take the colour of the last move.
    const target = cx + this.x * skater;
    const sway = this.calm ? 0 : Math.sin(clock * 0.9) * w * 0.03;
    for (const [from, color] of [[w * 0.08, this.tint], [w * 0.92, this.tint], [cx, "#fff3cf"]] as const) {
      const beam = c.createLinearGradient(from, -10, target, skaterY);
      beam.addColorStop(0, color);
      beam.addColorStop(1, `${color}00`);
      c.globalAlpha = 0.16 + this.warm * 0.2 + pulse * 0.05;
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(from - 7, -10);
      c.lineTo(from + 7, -10);
      c.lineTo(target + sway + skater * 0.36, skaterY + 14);
      c.lineTo(target + sway - skater * 0.36, skaterY + 14);
      c.fill();
    }
    c.restore();

    if (this.look.decor === "arena") this.drawFloodlights(c, beats, pulse, fever);
    else this.drawBulbs(c, beats, pulse, fever);
    // A haze where the stands meet the floor.
    const { haze: hue } = this.look;
    const haze = c.createLinearGradient(0, horizon - h * 0.16, 0, horizon);
    haze.addColorStop(0, `${hue}00`);
    haze.addColorStop(1, `${hue}40`);
    c.fillStyle = haze;
    c.fillRect(0, horizon - h * 0.16, w, h * 0.16);
  }

  /** Four banks of white lamps that flare on the beat, and camera flashes in the stands. */
  private drawFloodlights(c: CanvasRenderingContext2D, beats: number, pulse: number, fever: boolean) {
    const { w, h, horizon } = this.at!;
    const lamp = Math.max(4, Math.min(8, w * 0.0065));
    [0.13, 0.36, 0.64, 0.87].forEach((at, bank) => {
      const x = at * w;
      const y = h * (bank % 3 ? 0.115 : 0.145);
      const hot = this.calm ? 0 : Math.floor(beats) % 2 === bank % 2 ? pulse : pulse * 0.35;
      const reach = lamp * (13 + hot * 5);
      const glow = c.createRadialGradient(x, y, 0, x, y, reach);
      glow.addColorStop(0, fever ? "#ffd34d" : "#dcecff");
      glow.addColorStop(1, fever ? "#ffd34d00" : "#dcecff00");
      c.globalAlpha = 0.35 + hot * 0.3;
      c.fillStyle = glow;
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      c.globalAlpha = 1;
      c.fillStyle = "#030816";
      c.fillRect(x - lamp * 5.6, y - lamp * 2.7, lamp * 11.2, lamp * 5.4);
      c.fillStyle = fever ? "#ffe9a8" : "#fff";
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.arc(x + ((i % 4) - 1.5) * lamp * 2.6, y + (i < 4 ? -1.2 : 1.2) * lamp, lamp * (0.85 + hot * 0.2), 0, Math.PI * 2);
        c.fill();
      }
    });
    if (this.calm) return;
    const tick = Math.floor(beats * 4);
    c.fillStyle = "#fff";
    for (let i = 0; i < 3; i++) {
      const spot = Math.abs(Math.sin((tick + i * 17) * 78.2) * 997) % 1;
      const rise = Math.abs(Math.sin((tick + i * 31) * 37.7) * 991) % 1;
      c.globalAlpha = 1 - (((beats * 4) % 1) + 1) % 1;
      c.beginPath();
      c.arc(spot * w, horizon - h * (0.1 + rise * 0.17), 3.5, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** Two strings of bulbs that swap on every beat. */
  private drawBulbs(c: CanvasRenderingContext2D, beats: number, pulse: number, fever: boolean) {
    const { w, h } = this.at!;
    const count = Math.max(9, Math.round(w / 62));
    for (let row = 0; row < 2; row++) {
      const sag = h * (0.07 + row * 0.03);
      const top = h * (0.085 + row * 0.055);
      const y = (t: number) => top + sag * 4 * t * (1 - t);
      c.strokeStyle = "#04151499";
      c.lineWidth = 1.5;
      c.beginPath();
      for (let i = 0; i <= 24; i++) c.lineTo((i / 24) * w, y(i / 24));
      c.stroke();
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5 + row * 0.5) / count;
        const on = (i + Math.floor(beats)) % 2 === 0;
        const color = fever ? GOLD : LANES[i % 4].color;
        const by = y(t) + 6;
        c.fillStyle = color;
        c.globalAlpha = on ? 0.18 + pulse * 0.2 : 0.06;
        c.beginPath();
        c.arc(t * w, by, 13, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = on ? 1 : 0.45;
        c.beginPath();
        c.arc(t * w, by, 4.2, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }

  private drawCrowd(c: CanvasRenderingContext2D, show: Show, beats: number, pulse: number) {
    const { w, horizon, dpr } = this.at!;
    const joy = show.status === "passed" ? 1 : show.crowd / 100;
    c.save();
    c.beginPath();
    c.rect(-20, -20, w + 40, horizon + 12);
    c.clip();
    this.rows.forEach((row, i) => {
      const rowH = row.height / dpr;
      const lift = this.calm ? 0 : Math.abs(Math.sin((beats + i * 0.5) * Math.PI)) * rowH * 0.2 * joy;
      c.drawImage(row, 0, horizon - rowH * (0.98 - i * 0.2) - lift, w, rowH);
    });
    c.restore();
    // Phone lights come out as the crowd warms up.
    const lights = Math.round(joy * w * 0.06);
    c.fillStyle = "#fff6d8";
    for (let i = 0; i < lights; i++) {
      const x = ((i * 0.618034) % 1) * w;
      const y = horizon - 14 - ((i * 0.7548) % 1) * (this.rows[0].height / dpr) * 0.75;
      c.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(i * 3.1 + beats * 0.8)) * (0.7 + pulse * 0.3);
      c.fillRect(x, y, 3, 3);
    }
    c.globalAlpha = 1;
    // Barrier.
    c.fillStyle = "#061a18";
    c.fillRect(0, horizon - 9, w, 11);
    c.fillStyle = this.look.rail;
    c.fillRect(0, horizon - 9, w, 2);
  }

  private drawFloor(c: CanvasRenderingContext2D, pulse: number, fever: boolean, dt: number) {
    const { cx, skaterY, skater, horizon, w, h } = this.at!;
    c.save();
    c.beginPath();
    c.rect(-20, horizon + 2, w + 40, h);
    c.clip();
    const x = cx + this.x * skater;
    const pool = c.createRadialGradient(0, 0, 0, 0, 0, skater * 0.75);
    const color = fever ? GOLD : this.tint;
    pool.addColorStop(0, `${color}90`);
    pool.addColorStop(1, `${color}00`);
    c.save();
    c.translate(x, skaterY);
    c.scale(1, 0.24);
    c.globalAlpha = 0.45 + this.warm * 0.35 + pulse * 0.15;
    c.fillStyle = pool;
    c.fillRect(-skater, -skater, skater * 2, skater * 2);
    c.restore();
    this.rings = this.rings.filter((ring) => (ring.age += dt) < 0.8);
    for (const ring of this.rings) {
      const t = ring.age / 0.8;
      const r = skater * (0.2 + t * (ring.big ? 1.5 : 0.75));
      c.globalAlpha = (1 - t) * 0.8;
      c.strokeStyle = ring.color;
      c.lineWidth = (ring.big ? 7 : 4) * (1 - t) + 1;
      c.beginPath();
      c.ellipse(x, skaterY, r, r * 0.24, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }

  private drawTrack(c: CanvasRenderingContext2D, show: Show, clock: number, beats: number, fever: boolean) {
    const { cx, track, h, hitY } = this.at!;
    const far = scaleAt(TRAVEL);
    const near = (h - this.at!.horizon) / (hitY - this.at!.horizon);
    const farY = this.rowY(far);
    const quad = (a: number, b: number) => {
      c.beginPath();
      c.moveTo(cx + a * track * far, farY);
      c.lineTo(cx + b * track * far, farY);
      c.lineTo(cx + b * track * near, h);
      c.lineTo(cx + a * track * near, h);
      c.closePath();
    };
    const fill = c.createLinearGradient(0, farY, 0, hitY);
    fill.addColorStop(0, "#04141400");
    fill.addColorStop(0.35, "#041414c0");
    fill.addColorStop(1, "#041414e8");
    c.fillStyle = fill;
    quad(-0.5, 0.5);
    c.fill();

    LANES.forEach((lane, i) => {
      if (!this.lit[i]) return;
      const beam = c.createLinearGradient(0, hitY, 0, farY);
      beam.addColorStop(0, lane.color);
      beam.addColorStop(0.75, `${lane.color}00`);
      c.globalAlpha = Math.min(1, this.lit[i]) * 0.5;
      c.fillStyle = beam;
      quad(i / 4 - 0.5, (i + 1) / 4 - 0.5);
      c.fill();
    });

    // Beat lines run down the track, stronger on each bar.
    const first = Math.ceil(beats - 0.2);
    for (let b = first; b * show.chart.beat < clock + TRAVEL; b++) {
      const s = scaleAt(b * show.chart.beat - clock);
      const y = this.rowY(s);
      c.globalAlpha = (b % 4 === 0 ? 0.42 : 0.16) * Math.min(1, s * 2.4);
      c.fillStyle = "#fff";
      c.fillRect(cx - (track * s) / 2, y, track * s, (b % 4 === 0 ? 3 : 2) * s);
    }
    c.globalAlpha = 1;
    for (let i = 0; i <= 4; i++) {
      const edge = i === 0 || i === 4;
      const line = c.createLinearGradient(0, farY, 0, hitY);
      line.addColorStop(0, "#ffffff00");
      line.addColorStop(1, edge ? (fever ? GOLD : "#ffffffb0") : "#ffffff30");
      c.strokeStyle = line;
      c.lineWidth = edge ? 3 : 1.5;
      c.beginPath();
      c.moveTo(cx + (i / 4 - 0.5) * track * far, farY);
      c.lineTo(cx + (i / 4 - 0.5) * track * near, h);
      c.stroke();
    }
  }

  private drawSkater(c: CanvasRenderingContext2D, clock: number, dt: number, fever: boolean, pulse: number) {
    const { cx, skaterY, skater } = this.at!;
    let lift = 0;
    let lean = 0;
    let grow = 1;
    if (this.move !== null) {
      this.moveAge += dt;
      const p = Math.min(1, this.moveAge / this.moveLength);
      const ease = 1 - (1 - p) ** 2.2;
      this.frame = this.from + (this.to - this.from) * ease;
      this.x = this.xFrom + (this.xTo - this.xFrom) * ease;
      const arc = Math.sin(p * Math.PI);
      if (this.move === 0) lean = this.side * arc * 0.13;
      if (this.move === 1) grow = 1 + arc * 0.03;
      if (this.move === 2) lift = arc * 0.17;
      if (this.move === "big") {
        lift = arc * 0.29;
        grow = 1 + arc * 0.04;
      }
      if (this.move === 3) grow = 1 + arc * 0.08;
      if (p === 1) {
        this.move = null;
        this.frame %= 36;
      }
    } else {
      // Between moves, sway back to the middle and keep time.
      this.x += (0 - this.x) * Math.min(1, dt * 1.6);
      lift = this.calm ? 0 : pulse * 0.012;
      lean = this.calm ? 0 : Math.sin(clock * 2) * 0.018;
    }
    if (this.stumble) lean += Math.sin(this.stumble * 14) * 0.1 * this.stumble;

    const x = cx + this.x * skater;
    const y = skaterY - lift * skater;
    c.fillStyle = "#03110f";
    c.globalAlpha = 0.5 - lift * 0.7;
    c.beginPath();
    c.ellipse(x, skaterY + 3, skater * 0.17 * (1 - lift), skater * 0.035, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    if (!this.sprite.naturalWidth) return;

    this.trail.push({ x, y, frame: this.frame });
    if (this.trail.length > 13) this.trail.shift();
    const stamp = (px: number, py: number, frame: number) => {
      const f = ((Math.floor(frame) % 36) + 36) % 36;
      const size = skater * 1.18 * grow * this.room;
      c.save();
      c.translate(px, py);
      c.rotate(lean);
      c.drawImage(this.sprite, (f % 6) * CELL, Math.floor(f / 6) * CELL, CELL, CELL, (-size * FOOT[f]) / CELL, (-size * FLOOR) / CELL, size, size);
      c.restore();
    };
    if (!this.calm && this.trail.length > 12 && (fever || (this.move !== null && this.move !== 0))) {
      c.globalCompositeOperation = "lighter";
      [0, 4, 8].forEach((i, n) => {
        c.globalAlpha = (fever ? 0.16 : 0.07) * (n + 1);
        stamp(this.trail[i].x, this.trail[i].y, this.trail[i].frame);
      });
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
    }
    stamp(x, y, this.frame);
  }

  private drawNotes(c: CanvasRenderingContext2D, show: Show, clock: number, fever: boolean) {
    const { cx, track, pad, hitY } = this.at!;
    const { notes } = show.chart;
    const seen: number[] = [];
    for (let i = show.next.note; i < notes.length; i++) {
      if (notes[i].time - clock > TRAVEL) break;
      const state = show.notes[i];
      if (state === "wait" || state === "holding") seen.push(i);
    }
    // Far to near, so closer notes sit on top.
    for (let k = seen.length - 1; k >= 0; k--) {
      const note = notes[seen[k]];
      const holding = show.notes[note.id] === "holding";
      const ahead = holding ? 0 : note.time - clock;
      const s = scaleAt(ahead);
      const y = holding ? hitY : this.rowY(s);
      const fade = Math.min(1, (TRAVEL - ahead) * 5) * (ahead < 0 ? 1 + ahead / show.reach / 1.4 : 1);
      // The vanishing twist: gone just before the ring.
      const hidden = show.song.vanish && !holding ? Math.max(0, Math.min(1, (ahead - 0.42) / 0.3)) : 1;
      const alpha = Math.max(0, fade) * hidden;
      c.globalAlpha = alpha;

      if (note.memory) {
        // The timing shows; which pad does not.
        const size = track * s;
        c.fillStyle = "#fffaf0";
        c.beginPath();
        c.roundRect(cx - size / 2, y - 11 * s, size, 22 * s, 11 * s);
        c.fill();
        c.fillStyle = "#17302b";
        c.font = `900 ${Math.round(30 * s)}px "Manrope Variable", sans-serif`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.beginPath();
        c.arc(cx, y, 24 * s, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = GOLD;
        c.fillText("?", cx, y + 1);
        continue;
      }

      const { color } = LANES[note.lane];
      const x = this.laneX(note.lane, s);
      if (note.hold) {
        const end = scaleAt(Math.min(TRAVEL, note.time + note.hold - clock));
        const half = pad * 0.42;
        c.fillStyle = holding || fever ? GOLD : color;
        c.globalAlpha *= holding ? 0.95 : 0.62;
        c.beginPath();
        c.moveTo(x - half * s, y);
        c.lineTo(x + half * s, y);
        c.lineTo(this.laneX(note.lane, end) + half * end, this.rowY(end));
        c.lineTo(this.laneX(note.lane, end) - half * end, this.rowY(end));
        c.fill();
        c.globalAlpha = alpha;
        if (holding && Math.random() < 0.5) this.burst(x, y, color, 1);
      }
      if (note.pair !== undefined && note.pair > note.lane) {
        c.fillStyle = "#fff";
        c.fillRect(x, y - 5 * s, this.laneX(note.pair, s) - x, 10 * s);
      }
      const size = pad * 3 * s * (holding ? 1.12 : 1);
      c.drawImage((fever ? this.goldDiscs : this.discs)[note.lane], x - size / 2, y - size * 0.36, size, size * 0.72);
    }
    c.globalAlpha = 1;
  }

  private drawPads(c: CanvasRenderingContext2D, pulse: number, down: boolean[]) {
    const { hitY, pad, h } = this.at!;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    LANES.forEach((lane, i) => {
      const x = this.laneX(i, 1);
      const lit = Math.min(1, this.lit[i]);
      const r = pad * (down[i] ? 0.94 : 1 + pulse * 0.03);
      c.save();
      c.translate(x, hitY);
      c.scale(1, 0.72);
      c.fillStyle = "#07201dcc";
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = lit * 0.85;
      c.fillStyle = lane.color;
      c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = lane.color;
      c.lineWidth = 5 + lit * 4;
      c.stroke();
      c.fillStyle = c.strokeStyle = lit > 0.5 ? "#1b1220" : lane.color;
      c.lineWidth = 4.5;
      c.lineCap = "round";
      glyph(c, i as Lane, r * 0.36);
      c.restore();

      const label = hitY + pad * 0.72 + 17;
      if (label > h - 6) return;
      c.fillStyle = "#fff";
      c.font = '800 14px "Manrope Variable", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(touch ? lane.name : `${lane.name}  ${lane.key}`, x, label);
    });
  }

  private drawSparks(c: CanvasRenderingContext2D, dt: number) {
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of this.sparks) {
      const drag = s.paper ? 1 - dt * 1.7 : 1;
      s.vx *= drag;
      s.vy = s.vy * drag + (s.paper ? 260 : 780) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      c.globalAlpha = Math.min(1, (s.life / s.span) * 2);
      c.fillStyle = s.color;
      if (s.paper) {
        const flip = Math.abs(Math.sin(s.life * 7 + s.size));
        c.fillRect(s.x, s.y, s.size, s.size * 1.5 * flip + 1);
      } else {
        c.beginPath();
        c.arc(s.x, s.y, s.size * (s.life / s.span), 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  private drawVerdict(c: CanvasRenderingContext2D, show: Show, dt: number) {
    const { cx, w, h, track } = this.at!;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.lineJoin = "round";
    if (show.combo >= 5) {
      // In the empty corner left of the track, level with the Fever button.
      const x = Math.max(w * 0.115, cx - track * 0.5);
      const comboY = this.rowY(0.42);
      const size = Math.min(84, h * 0.09, w * 0.15) * (1 + (this.calm ? 0 : this.pop * 0.16));
      c.font = `400 ${size}px Anton, sans-serif`;
      c.fillStyle = inFever(show) ? GOLD : "#fff";
      c.fillText(String(show.combo), x, comboY);
      c.font = '800 14px "Manrope Variable", sans-serif';
      c.fillText("combo", x, comboY + 19);
    }
    const y = this.rowY(0.5);
    const { verdict } = this;
    if (!verdict || (verdict.age += dt) > 0.6) return;
    c.globalAlpha = Math.min(1, (0.6 - verdict.age) * 5);
    c.font = `900 ${Math.min(30, h * 0.036)}px "Manrope Variable", sans-serif`;
    c.lineWidth = 6;
    c.strokeStyle = "#041414cc";
    const vy = y + Math.min(38, h * 0.045) - (this.calm ? 0 : verdict.age * 14);
    c.strokeText(verdict.text, cx, vy);
    c.fillStyle = verdict.color;
    c.fillText(verdict.text, cx, vy);
    c.globalAlpha = 1;
  }
}
