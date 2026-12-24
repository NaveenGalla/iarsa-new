"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import spin from "../../public/journey/spin.webp";

export interface RoadStep {
  title: string;
  headline: string;
  body: string;
  stat: string;
  statLabel: string;
  grow: string;
  growNote: string;
}

/* The world is drawn in a 1200 x 900 box. The road climbs a hill in
   switchbacks from the rink at Shivaji Park (bottom left) to a podium on the
   summit. A camera follows the skater through it and pulls back at the end. */
const ROAD =
  "M40 842 C 120 836, 170 816, 230 806 C 420 782, 580 782, 720 772 C 960 756, 1180 720, 1120 640 C 1080 590, 960 572, 820 562 C 640 548, 480 502, 330 472 C 180 442, 60 400, 140 332 C 220 264, 420 222, 560 198";
const STATIONS: [number, number][] = [
  [230, 806],
  [720, 772],
  [820, 562],
  [330, 472],
  [560, 198],
];
const PODIUM_TOP: [number, number] = [655, 112];
// The prop at each stop; while she is there the camera frames her with it.
const FOCUS_X = [300, 800, 980, 595, 655];
// Name plates for each stop, read in the closing wide shot.
const PLATES: [number, number][] = [
  [200, 896],
  [720, 830],
  [880, 622],
  [330, 532],
  [655, 236],
];

/* spin.webp: 36 frames of one full artistic spin, 6 x 6 cells of 320px,
   baked from the site's mascot. Frame 0 is her travelling arabesque.
   ANCHOR is where the wheel she stands on touches the floor in each frame. */
const CELL = 320;
const FRAMES = 36;
const ANCHOR: [number, number][] = [
  [0.5363, 0.9242], [0.5478, 0.9242], [0.5581, 0.9242], [0.5667, 0.9242], [0.5733, 0.9223], [0.5775, 0.9223],
  [0.579, 0.9205], [0.5779, 0.9205], [0.5736, 0.9186], [0.5639, 0.9167], [0.5498, 0.9186], [0.534, 0.9186],
  [0.5198, 0.9186], [0.5102, 0.9167], [0.5071, 0.9148], [0.5103, 0.9129], [0.5176, 0.9091], [0.5252, 0.911],
  [0.5292, 0.9129], [0.5268, 0.9148], [0.5179, 0.9167], [0.5038, 0.9167], [0.487, 0.9167], [0.4702, 0.9167],
  [0.4555, 0.9167], [0.4445, 0.9167], [0.4377, 0.9167], [0.4358, 0.9186], [0.4391, 0.9186], [0.4478, 0.9205],
  [0.4589, 0.9205], [0.4713, 0.9223], [0.4844, 0.9242], [0.4977, 0.9242], [0.511, 0.9242], [0.5239, 0.9242],
];
// What she does on arriving at each station: the beginner wobbles, then
// every stop adds a revolution and each one comes round faster.
const MOVES = [
  { revs: 0, ms: 0 },
  { revs: 1, ms: 950 },
  { revs: 2, ms: 1300 },
  { revs: 3, ms: 1500 },
  { revs: 4, ms: 1700 },
];

// On the first leg she is a beginner: upright, arms out for balance, wobbling.
const BEGINNER = 8;

// Extra beat of pinned scroll after reaching the podium so the Pride finale
// (wide reveal, spin, flag, copy) stays in view before moving to the next section.
const END_HOLD = 1;

// She grows up as she climbs: about twice as tall at the podium.
const sizeAt = (p: number) => 92 + p * 96;

// Sky and light over the climb: dawn at the rink, golden hour at Nationals,
// night and floodlights on the summit. [progress, sky top, sky bottom, tint rgba]
const SKY: [number, string, string, [number, number, number, number]][] = [
  [0, "#ffd3b0", "#fff4e2", [255, 170, 120, 0.06]],
  [0.38, "#cfe8ee", "#fdfbef", [255, 255, 255, 0]],
  [0.66, "#ffb066", "#ffe7b4", [255, 138, 60, 0.14]],
  [0.84, "#33406e", "#f2875a", [90, 70, 120, 0.12]],
  [1, "#0a1a30", "#203e5c", [30, 60, 110, 0.12]],
];
// spread evenly over the upper sky (an R2 low-discrepancy sequence)
const STARS = Array.from({ length: 34 }, (_, i) => [
  (0.5 + (i + 1) * 0.7548777) % 1,
  ((0.5 + (i + 1) * 0.5698403) % 1) * 0.5,
  i % 3 ? 1.4 : 2.2,
]);

// Trees [x, y, scale] and bushes [x, y] dotted over the hill, clear of the road.
const TREES: [number, number, number][] = [
  [530, 712, 1],
  [585, 698, 1.25],
  [630, 716, 0.9],
  [60, 566, 1.1],
  [112, 600, 0.85],
  [1090, 380, 1],
  [1160, 430, 1.2],
  [1250, 520, 1.3],
  [1180, 860, 1.1],
  [-150, 640, 1.2],
];
const BUSHES: [number, number][] = [
  [300, 880],
  [610, 872],
  [880, 866],
  [210, 560],
  [1010, 790],
  [-60, 700],
];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c: number[]) => `rgb(${c.map(Math.round).join(",")})`;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function sky(p: number) {
  let i = 0;
  while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++;
  const [p0, t0, b0, c0] = SKY[i];
  const [p1, t1, b1, c1] = SKY[i + 1];
  const t = smooth(0, 1, (p - p0) / (p1 - p0));
  return { top: rgb(mix(hex(t0), hex(t1), t)), bottom: rgb(mix(hex(b0), hex(b1), t)), tint: mix(c0, c1, t) };
}

interface Ghost {
  x: number;
  y: number;
  size: number;
  facing: number;
}

function Sprite({ size, frame = 0 }: { size: number; frame?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${(frame % 6) * CELL} ${Math.floor(frame / 6) * CELL} ${CELL} ${CELL}`}
      overflow="hidden"
    >
      <image href={spin.src} width={CELL * 6} height={CELL * 6} />
    </svg>
  );
}

export function JourneyRoad({ steps }: { steps: RoadStep[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const road = useRef<SVGPathElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const skater = useRef<SVGGElement>(null);
  const shadow = useRef<SVGEllipseElement>(null);
  const tag = useRef<SVGGElement>(null);
  const [active, setActive] = useState(0);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const repaint = useRef<() => void>(() => {});
  useEffect(() => repaint.current());

  useEffect(() => {
    const path = road.current!;
    const root = svg.current!;
    const total = path.getTotalLength();
    const q = <T extends Element>(s: string) => root.querySelector<T>(s)!;
    const qa = (s: string) => root.querySelectorAll<SVGGElement>(s);
    const sprite = skater.current!.querySelector("svg")!;
    const skyTop = q<SVGStopElement>("#jrSkyTop");
    const skyBottom = q<SVGStopElement>("#jrSkyBottom");
    const tint = q<SVGRectElement>(".jrTint");
    const sun = q<SVGCircleElement>(".jrSun");
    const moon = q<SVGGElement>(".jrMoon");
    const stars = q<SVGGElement>(".jrStars");
    const clouds = q<SVGGElement>(".jrClouds");
    const worlds = qa(".jrWorld");
    const far = q<SVGGElement>(".jrFar");
    const fills = root.querySelectorAll<SVGRectElement>(".jrScreen");

    const tangent = (l: number) => {
      const a = path.getPointAtLength(Math.min(total, l + 6));
      const b = path.getPointAtLength(Math.max(0, l - 6));
      return [a.x - b.x, a.y - b.y];
    };

    // Path length at each station, found by sampling the road.
    const marks = STATIONS.map(([sx, sy]) => {
      let best = 0,
        bestD = Infinity;
      for (let l = 0; l <= total; l += 4) {
        const p = path.getPointAtLength(l);
        const d = (p.x - sx) ** 2 + (p.y - sy) ** 2;
        if (d < bestD) {
          bestD = d;
          best = l;
        }
      }
      return best;
    });
    marks[marks.length - 1] = total;

    // Where she stood at each earlier stop, at the size she was then.
    setGhosts(
      marks.slice(0, -1).map((m) => {
        const p = path.getPointAtLength(m);
        return { x: p.x, y: p.y, size: sizeAt(m / total), facing: tangent(m)[0] >= 0 ? 1 : -1 };
      }),
    );

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 1200;
    const H = 900;
    let shown = 0; // eased distance actually drawn
    let target = 0;
    let facing = 1;
    let frame = 0;
    let lastActive = -1;
    let move: { i: number; start: number; from: number } | null = null;
    let look = 1; // camera look-ahead, eased so it doesn't snap at a switchback
    let pullS = 0; // camera pull-back on long rides, eased so the zoom never snaps
    let last = 0; // previous frame time, so easing runs at the same speed at any frame rate
    let openWas = -1;
    const frameEl = wrap.current!.querySelector<HTMLElement>(".jrFrame")!;
    const copyEl = wrap.current!.querySelector<HTMLElement>(".jrCopy")!;
    let px = 1; // screen pixels per scene unit
    // On wide screens the copy floats over the left of the map, so the camera
    // frames her in the space to its right.
    let cover = 0; // scene units covered by the copy card
    // On phones the card docks at the bottom and the traits run along the top,
    // so the camera frames her in the band between them.
    let coverT = 0,
      coverB = 0;

    const measure = () => {
      const r = root.getBoundingClientRect();
      px = r.height / H || 1;
      W = r.height ? Math.round((H * r.width) / r.height) : 1200;
      const card = wrap.current!.querySelector<HTMLElement>(".jrCopy")!.getBoundingClientRect();
      const phone = innerWidth <= 900;
      cover = !phone && r.height ? Math.max(0, card.right + 90 - r.left) / px : 0;
      const hud = wrap.current!.querySelector<HTMLElement>(".jrHud")!.getBoundingClientRect();
      coverT = phone && r.height ? Math.max(0, hud.bottom + 8 - r.top) / px : 0;
      coverB = phone && r.height ? Math.max(0, r.bottom - card.top + 12) / px : 0;
      root.setAttribute("viewBox", `0 0 ${W} ${H}`);
      fills.forEach((f) => f.setAttribute("width", String(W)));
    };

    // Scroll is split into equal beats; each beat carries her to the next
    // station with a short hold to read the copy, plus a trailing finale hold
    // at the summit so Pride stays in view before unsticking.
    const read = () => {
      const el = wrap.current!;
      const r = el.getBoundingClientRect();
      const run = el.offsetHeight - innerHeight;
      const p = Math.min(Math.max(-r.top / run, 0), 1);
      // As the section scrolls in, the board opens out from a card to the
      // full screen.
      // Written only when it changes, and only on the two elements that use
      // it, so scrolling doesn't restyle the whole drawing.
      const open = reduce ? 1 : Math.round(smooth(0.85, 0.05, r.top / innerHeight) * 200) / 200;
      if (open !== openWas) {
        openWas = open;
        frameEl.style.setProperty("--open", String(open));
        copyEl.style.setProperty("--open", String(open));
        frameEl.classList.toggle("open", open >= 1);
      }
      const beats = steps.length - 1;
      const totalBeats = beats + END_HOLD;
      const x = p * totalBeats;
      const i = Math.min(Math.floor(x), beats - 1);
      const t = x >= beats ? 1 : smooth(0.18, 0.82, x - i);
      target = x >= beats ? total : marks[i] + (marks[i + 1] - marks[i]) * t;
    };

    const paint = (now: number) => {
      frame = 0;
      // Frame time in 60fps frames: 1 at 60Hz, 0.5 at 120Hz, more after a drop.
      const dt = last ? Math.min(4, (now - last) / 16.67) : 1;
      last = now;
      const ease = (k: number) => 1 - (1 - k) ** dt;
      // Ease towards the scroll target, but never faster than a steady skate,
      // so a jump from step 1 to step 5 is a quick ride, not a teleport.
      const cap = total * 0.02 * dt;
      shown = reduce ? target : shown + Math.max(-cap, Math.min(cap, (target - shown) * ease(0.14)));
      if (Math.abs(target - shown) < 0.3) shown = target;

      const at = path.getPointAtLength(shown);
      const [dx, dy] = tangent(shown);
      if (Math.abs(dx) > 1.5) facing = dx > 0 ? 1 : -1;
      const lean = Math.max(-12, Math.min(12, ((Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI) * 0.4));
      const progress = shown / total;
      const size = sizeAt(progress);

      // Station reached?
      let a = 0;
      marks.forEach((m, i) => {
        if (shown >= m - 2) a = i;
      });
      if (a !== lastActive) {
        if (a > lastActive && lastActive >= 0 && MOVES[a].revs && !reduce)
          move = { i: a, start: now, from: lastActive === 0 ? BEGINNER : 0 };
        lastActive = a;
        setActive(a);
      }

      // First leg: the beginner wobbles, less and less as she nears her
      // first routine. After that she glides in an arabesque, and on arriving
      // at each stop spins once more than last time, and faster.
      const learning = shown < marks[1] - 2;
      let f = learning ? BEGINNER : 0;
      const wobble = learning && !reduce ? Math.sin(shown / 7) * 13 * (1 - shown / marks[1]) ** 0.7 : 0;
      if (move) {
        const m = MOVES[move.i];
        const t = Math.min(1, (now - move.start) / m.ms);
        // speed up into the spin, then check out into the arabesque
        const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        f = Math.floor(move.from + e * (m.revs * FRAMES - move.from)) % FRAMES;
        if (t >= 1) move = null;
      }
      const glide = reduce || move ? 0 : Math.abs(Math.sin(shown / 22)) * -3;

      let x = at.x,
        y = at.y + glide;
      // Final hop from the end of the road onto the top of the podium.
      const hop = smooth(0.975, 1, progress);
      if (hop > 0) {
        x = at.x + (PODIUM_TOP[0] - at.x) * hop;
        y = at.y + (PODIUM_TOP[1] - at.y) * hop - Math.sin(hop * Math.PI) * 46;
      }
      const [ax, ay] = ANCHOR[f];
      skater.current!.setAttribute(
        "transform",
        `translate(${x} ${y}) rotate(${lean * facing * (1 - hop) + wobble}) scale(${facing} 1) translate(${-size * ax} ${-size * ay})`,
      );
      sprite.setAttribute("width", String(size));
      sprite.setAttribute("height", String(size));
      sprite.setAttribute("viewBox", `${(f % 6) * CELL} ${Math.floor(f / 6) * CELL} ${CELL} ${CELL}`);
      // The trait tag floats just ahead of her, clear of the props she reaches;
      // at the first stop it sits behind her so the Shivaji Park sign stays clear.
      const side = lastActive === 0 ? -1 : 1;
      tag.current!.setAttribute("transform", `translate(${x + side * facing * size * 0.62} ${y - size * 0.98})`);
      shadow.current!.setAttribute("cx", String(x));
      shadow.current!.setAttribute("cy", String((hop > 0 ? y : at.y) + 3));
      shadow.current!.setAttribute("rx", String(size * 0.2));
      trail.current!.style.strokeDashoffset = String(1 - progress);

      // Camera: close on her while she climbs, then pull back to show the
      // whole road, her earlier selves and the podium.
      const free = W - cover;
      const ox = cover + free / 2; // screen x the camera centres on
      const freeH = H - coverT - coverB;
      const oy = coverT + freeH / 2; // screen y the camera centres on
      const wide = Math.min(freeH / 1000, free / 1320);
      const reveal = reduce ? 1 : smooth(0.9, 1, progress);
      // On a long jump between steps, pull back so the ride reads as a ride.
      const far2 = reduce ? 0 : smooth(total * 0.12, total * 0.3, Math.abs(target - shown)) * 0.85;
      pullS = reduce ? far2 : pullS + (far2 - pullS) * ease(0.06);
      const pull = Math.max(reveal, pullS);
      // closer on small screens, so she is never a speck on a phone
      // but never so close that she overflows the space she is framed in
      const close = Math.min(
        (1.4 - 0.22 * progress) * Math.min(1.7, Math.max(1, 0.62 / px)),
        (0.5 * freeH) / size,
      );
      const z = close * (1 - pull) + wide * pull;
      look = reduce ? facing : look + (facing - look) * ease(0.06);
      // keep her in the lower third, looking a little ahead of where she skates
      let near = 0,
        gap = Infinity;
      marks.forEach((m, i) => {
        if (Math.abs(shown - m) < gap) {
          gap = Math.abs(shown - m);
          near = i;
        }
      });
      const atStop = 1 - smooth(10, 90, gap);
      const travel = x + look * (free / 2 / close) * 0.28;
      const framed = (x + FOCUS_X[near]) / 2;
      let cx = (travel * (1 - atStop) + framed * atStop) * (1 - pull) + 600 * pull;
      let cy = (y - (freeH / 2 / close) * 0.3) * (1 - pull) + 420 * pull;
      // keep the visible part of the world inside the drawn scene
      const left = ox / z,
        right = (W - ox) / z,
        up = oy / z,
        down = (H - oy) / z;
      cx = left + right > 1500 + cover / z ? 600 : Math.min(Math.max(cx, left - 150 - cover / z), 1350 - right);
      cy =
        up + down > 1300 + (coverT + coverB) / z
          ? 420
          : Math.min(Math.max(cy, up - 200 - coverT / z), 1000 - down + coverB / z);
      const cam = `translate(${ox} ${oy}) scale(${z}) translate(${-cx} ${-cy})`;
      worlds.forEach((g) => g.setAttribute("transform", cam));
      // the far hills move at half the speed, for depth
      const k = 0.45;
      far.setAttribute(
        "transform",
        `translate(${ox} ${oy}) scale(${1 + (z - 1) * k}) translate(${-(600 + (cx - 600) * k)} ${-(450 + (cy - 450) * k)})`,
      );

      // Time of day.
      const s = sky(progress);
      skyTop.setAttribute("stop-color", s.top);
      skyBottom.setAttribute("stop-color", s.bottom);
      tint.setAttribute("fill", rgb(s.tint.slice(0, 3)));
      tint.setAttribute("opacity", String(s.tint[3]));
      const arc = Math.min(1, progress / 0.86);
      sun.setAttribute("cx", String(W * (0.12 + 0.78 * arc)));
      sun.setAttribute("cy", String(H * (0.5 - 0.36 * Math.sin(Math.PI * arc))));
      sun.setAttribute("opacity", String(1 - smooth(0.78, 0.88, progress)));
      const nightness = smooth(0.8, 0.98, progress);
      moon.setAttribute("transform", `translate(${W * 0.16} ${H * 0.14})`);
      moon.setAttribute("opacity", String(nightness));
      stars.setAttribute("opacity", String(nightness));
      clouds.setAttribute("transform", `translate(${-progress * W * 0.25} 0)`);
      clouds.setAttribute("opacity", String(1 - nightness));

      if (shown !== target || move || Math.abs(look - facing) > 0.01 || Math.abs(pullS - far2) > 0.002)
        frame = requestAnimationFrame(paint);
      else last = 0;
    };

    // On leaving the page, the section goes before the cleanup below runs, so a
    // last resize or scroll can still arrive with nothing left to measure.
    const onScroll = () => {
      if (!wrap.current) return;
      read();
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onResize = () => {
      if (!wrap.current) return;
      measure();
      onScroll();
    };
    repaint.current = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    measure();
    onScroll();
    shown = target; // start where the page is, not with a ride from the start line
    const ro = new ResizeObserver(onResize);
    ro.observe(root);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      repaint.current = () => {};
      cancelAnimationFrame(frame);
      ro.disconnect();
      removeEventListener("scroll", onScroll);
    };
  }, [steps.length]);

  const jump = (i: number) => {
    const el = wrap.current;
    if (!el) return;
    const run = el.offsetHeight - innerHeight;
    const top = el.getBoundingClientRect().top + scrollY;
    const totalBeats = steps.length - 1 + END_HOLD;
    scrollTo({ top: top + run * Math.min(1, i / totalBeats + (i ? 0.002 : 0)) });
  };

  const on = (i: number) => (i <= active ? " on" : "");

  return (
    <div ref={wrap} className="jr" style={{ "--n": steps.length + END_HOLD } as CSSProperties}>
      <div className="jrStage">
        <div className="jrCopy">
          {/* the section title, kept in view for the whole climb */}
          <p className="jrTitle" aria-hidden="true">
            Every skater <em>starts small.</em>
          </p>
          <div className="jrCards">
            {steps.map((s, i) => (
              <article key={s.title} className={i === active ? "now" : undefined} aria-hidden={i !== active}>
                <small>
                  <b>0{i + 1}</b> {s.title}
                </small>
                <h3>{s.headline}</h3>
                <p>{s.body}</p>
                <div className="jrFacts">
                  <div>
                    <strong>{s.stat}</strong>
                    <span>{s.statLabel}</span>
                  </div>
                  <div>
                    <span>What it builds</span>
                    <em>{s.grow}</em>
                    <span>{s.growNote}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <ol className="jrRail" aria-label="Journey steps">
            {steps.map((s, i) => (
              <li key={s.title} className={i === active ? "now" : i < active ? "done" : undefined}>
                <button type="button" onClick={() => jump(i)}>
                  <span>0{i + 1}</span>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="jrBoard">
          <div className="jrFrame">
            <div className="jrHud" aria-label="What she has built so far">
              <span>Growing up at IARSA</span>
              <ol>
                {steps.map((s, i) => (
                  <li key={s.grow} className={i < active ? "got" : i === active ? "got new" : undefined}>
                    {s.grow}
                  </li>
                ))}
              </ol>
            </div>
            <svg
              ref={svg}
              viewBox="0 0 1200 900"
              preserveAspectRatio="xMidYMid slice"
              role="img"
              aria-label={`Illustration: a young skater climbs a winding road from the rink at Shivaji Park to a podium, growing taller and spinning faster at every stop. Now at step ${active + 1}, ${steps[active].title}.`}
            >
              <defs>
                <linearGradient id="jrSky" x1="0" y1="0" x2="0" y2="1">
                  <stop id="jrSkyTop" offset="0" stopColor="#ffd3b0" />
                  <stop id="jrSkyBottom" offset="0.75" stopColor="#fff4e2" />
                </linearGradient>
                <radialGradient id="jrGlow">
                  <stop offset="0" stopColor="#fff4b8" stopOpacity="0.9" />
                  <stop offset="1" stopColor="#fff4b8" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* ---- sky: fixed to the screen ---- */}
              <rect className="jrScreen" width={1200} height={900} fill="url(#jrSky)" />
              <g className="jrStars">
                {STARS.map(([sx, sy, r], i) => (
                  <circle key={i} cx={`${sx * 100}%`} cy={`${sy * 100}%`} r={r} />
                ))}
              </g>
              <circle className="jrSun" cx={140} cy={450} r={70} />
              <g className="jrMoon">
                <circle r={34} />
                <circle className="bite" cx={14} cy={-8} r={30} />
              </g>
              <g className="jrClouds">
                <path d="M150 150 a28 28 0 0 1 52 -12 a34 34 0 0 1 62 10 a22 22 0 0 1 4 42 h-112 a22 22 0 0 1 -6 -40z" />
                <path d="M640 110 a22 22 0 0 1 40 -10 a28 28 0 0 1 50 8 a18 18 0 0 1 2 34 h-88 a18 18 0 0 1 -4 -32z" />
                <path d="M1020 230 a22 22 0 0 1 40 -10 a28 28 0 0 1 50 8 a18 18 0 0 1 2 34 h-88 a18 18 0 0 1 -4 -32z" />
              </g>

              {/* ---- far hills: half-speed parallax ---- */}
              <g className="jrFar">
                <path className="jrHillBack" d="M-600 560 C -300 470 -100 430 100 440 C 260 450 330 360 470 340 C 600 322 700 360 800 380 C 960 410 1100 330 1300 300 C 1500 280 1700 330 1800 360 L1800 1400 L-600 1400 Z" />
              </g>

              {/* ---- the world the camera moves through ---- */}
              <g className="jrWorld">
                <path className="jrHill" d="M-400 1300 L-400 520 C -200 470 -60 420 60 380 C 200 320 330 240 470 214 C 560 196 650 178 740 196 C 900 230 1040 350 1200 450 C 1320 520 1450 560 1600 580 L1600 1300 Z" />
                <path className="jrHillFront" d="M-400 1300 L-400 740 C -100 700 200 690 420 690 C 620 694 820 730 1000 700 C 1200 668 1400 650 1600 660 L1600 1300 Z" />
                {/* the sea at Vizag, past the start of the road */}
                <path className="jrSea" d="M-600 836 C -420 826 -260 832 -150 846 C -70 856 -30 876 -20 910 C -10 950 -40 1000 -60 1300 L-600 1300 Z" />
                <path className="jrSurf" d="M-560 860 q 30 -10 60 0 t 60 0 M-420 900 q 30 -10 60 0 t 60 0 M-260 880 q 30 -10 60 0 t 60 0" />

                <g className="jrPalm" transform="translate(-10 790)">
                  <path d="M0 0 C 6 -40 10 -80 26 -120" />
                  <path className="leaf" d="M26 -120 c -30 -10 -50 0 -62 18 M26 -120 c 30 -14 52 -6 64 10 M26 -120 c -10 -26 -32 -36 -52 -36 M26 -120 c 14 -24 36 -30 56 -26 M26 -120 c 0 24 -6 38 -20 50" />
                </g>
                <g className="jrPalm" transform="translate(1110 860) scale(0.8)">
                  <path d="M0 0 C -6 -40 -12 -80 -28 -120" />
                  <path className="leaf" d="M-28 -120 c 30 -10 50 0 62 18 M-28 -120 c -30 -14 -52 -6 -64 10 M-28 -120 c 10 -26 32 -36 52 -36 M-28 -120 c -14 -24 -36 -30 -56 -26" />
                </g>

                <g className="jrDecor">
                  {TREES.map(([tx, ty, ts]) => (
                    <g key={`t${tx}`} transform={`translate(${tx} ${ty}) scale(${ts})`}>
                      <rect className="trunk" x={-4} y={-30} width={8} height={30} rx={3} />
                      <circle className="leaf2" cx={0} cy={-46} r={24} />
                      <circle className="leaf1" cx={-8} cy={-52} r={15} />
                    </g>
                  ))}
                  {BUSHES.map(([bx, by]) => (
                    <g key={`b${bx}`} transform={`translate(${bx} ${by})`}>
                      <circle className="leaf2" cx={-14} cy={-8} r={12} />
                      <circle className="leaf2" cx={12} cy={-8} r={13} />
                      <circle className="leaf1" cx={0} cy={-15} r={15} />
                    </g>
                  ))}
                </g>

                {/* where every skater starts */}
                <g className="jrHome" transform="translate(292 612)">
                  <line x1={18} y1={44} x2={18} y2={96} />
                  <line x1={168} y1={44} x2={168} y2={96} />
                  <rect x={-10} y={0} width={206} height={46} rx={8} />
                  <text x={93} y={20} textAnchor="middle">Shivaji Park</text>
                  <text className="sub" x={93} y={37} textAnchor="middle">Visakhapatnam</text>
                </g>

                {/* station 4: the Nationals arena, up on the hill */}
                <g className={`jrSt jrArena${on(3)}`}>
                  <line className="pole" x1={446} y1={458} x2={446} y2={330} />
                  <line className="pole" x1={744} y1={458} x2={744} y2={330} />
                  <path className="stand" d="M462 458 L488 378 L702 378 L728 458 Z" />
                  <rect className="roof" x={478} y={368} width={234} height={12} rx={4} />
                  <g className="crowd">
                    {[392, 410, 428].map((cy, row) =>
                      Array.from({ length: 13 - row }, (_, c) => (
                        <circle key={`${row}-${c}`} cx={500 + row * 6 + c * 16} cy={cy} r={5.5} className={`c${(c + row) % 3}`} />
                      )),
                    )}
                  </g>
                  <rect className="banner" x={520} y={430} width={150} height={26} rx={6} />
                  <text className="bannerText" x={595} y={449} textAnchor="middle">NATIONALS</text>
                  <rect className="deck" x={450} y={456} width={290} height={8} rx={4} />
                </g>

                {/* the road, and the start line at the rink */}
                <path ref={road} className="jrRoad" d={ROAD} />
                <path className="jrLane" d={ROAD} />
                <g className="jrStart" transform="translate(62 818)">
                  {[0, 1, 2, 3, 4, 5].map((r) =>
                    [0, 1].map((c) => (
                      <rect key={`${r}${c}`} x={c * 8} y={r * 8} width={8} height={8} className={(r + c) % 2 ? "dark" : undefined} />
                    )),
                  )}
                </g>

                {/* station 1: first wheels, between the cones */}
                <g className={`jrSt jrCones${on(0)}`}>
                  {[
                    [150, 762],
                    [310, 756],
                    [370, 754],
                  ].map(([cx, cy]) => (
                    <g key={cx} transform={`translate(${cx} ${cy})`}>
                      <g className="coneG">
                        <path className="cone" d="M-9 0 L0 -30 L9 0 Z" />
                        <rect className="coneBase" x={-13} y={-2} width={26} height={5} rx={2} />
                      </g>
                    </g>
                  ))}
                </g>

                {/* station 2: the first routine, set to music */}
                <g className={`jrSt jrMusic${on(1)}`} transform="translate(850 680) scale(0.75)">
                  <rect className="box" x={0} y={0} width={120} height={70} rx={14} />
                  <circle className="spk" cx={32} cy={38} r={19} />
                  <circle className="spk" cx={88} cy={38} r={19} />
                  <circle className="cone2" cx={32} cy={38} r={7} />
                  <circle className="cone2" cx={88} cy={38} r={7} />
                  <path className="handle" d="M24 0 V -14 H 96 V 0" />
                  <g className="notes">
                    <path d="M30 -30 v -34 l 22 -6 v 30" />
                    <circle cx={26} cy={-28} r={7} />
                    <circle cx={48} cy={-38} r={7} />
                    <path d="M96 -40 v -30" />
                    <circle cx={92} cy={-38} r={7} />
                  </g>
                </g>

                {/* station 3: one attempt in front of the judges */}
                <g className={`jrSt jrJudges${on(2)}`} transform="translate(880 340)">
                  {[30, 100, 170].map((x, k) => (
                    <g key={x} className="judge" transform={`translate(${x} 0)`}>
                      <path className={`body b${k}`} d="M-20 44 C -20 22, 20 22, 20 44 Z" />
                      <circle className="head" cy={12} r={12} />
                      <path className="hair" d="M-12 10 C -12 -4, 12 -4, 12 10 C 6 4, -6 4, -12 10 Z" />
                    </g>
                  ))}
                  <rect className="table" x={0} y={40} width={200} height={40} rx={6} />
                  <text className="tableText" x={100} y={66} textAnchor="middle">JUDGES</text>
                  {[30, 100, 170].map((x, k) => (
                    <g key={x} transform={`translate(${x + 26} 40)`}>
                      <g className="paddle" style={{ "--k": k } as CSSProperties}>
                        <line x1={0} y1={0} x2={0} y2={-34} />
                        <rect x={-22} y={-74} width={44} height={40} rx={6} />
                        <path d="M-8 -54 l 6 7 l 12 -14" />
                      </g>
                    </g>
                  ))}
                </g>

                {/* station 5: the podium on the summit */}
                <g className={`jrSt jrPodium${on(4)}`}>
                  <rect className="plinth" x={540} y={200} width={230} height={14} rx={5} />
                  <rect className="tier two" x={548} y={146} width={70} height={56} rx={4} />
                  <rect className="tier three" x={692} y={164} width={70} height={38} rx={4} />
                  <rect className="tier one" x={616} y={112} width={78} height={90} rx={4} />
                  <text className="tierNum" x={655} y={170} textAnchor="middle">1</text>
                  <text className="tierNum small" x={583} y={186} textAnchor="middle">2</text>
                  <text className="tierNum small" x={727} y={194} textAnchor="middle">3</text>
                  <line className="pole" x1={800} y1={200} x2={800} y2={30} />
                  <g className="flag">
                    <rect x={802} y={34} width={60} height={13} fill="#ff9933" />
                    <rect x={802} y={47} width={60} height={13} fill="#fff" />
                    <rect x={802} y={60} width={60} height={13} fill="#138808" />
                    <circle cx={832} cy={53.5} r={4.4} fill="none" stroke="#000080" strokeWidth={1.4} />
                  </g>
                </g>

                <ellipse ref={shadow} className="jrShadow" cx={40} cy={846} rx={20} ry={5} />
              </g>

              {/* ---- light: a tint for the time of day, then everything that glows ---- */}
              <rect className="jrScreen jrTint" width={1200} height={900} opacity={0} />
              <g className="jrWorld">
                <path ref={trail} className="jrTrail" d={ROAD} pathLength={1} />

                <g className={`jrArenaLights${on(3)}`}>
                  <polygon className="beam" points="446,338 470,458 560,458" />
                  <polygon className="beam" points="744,338 630,458 720,458" />
                  <rect className="lamp" x={430} y={322} width={32} height={16} rx={4} />
                  <rect className="lamp" x={728} y={322} width={32} height={16} rx={4} />
                  <g className="medals">
                    {[555, 595, 635].map((x, k) => (
                      <g key={x} transform={`translate(${x} 352)`}>
                        <g className="medal" style={{ "--k": k } as CSSProperties}>
                          <path d="M-6 -18 L0 -6 L6 -18" />
                          <circle r={9} />
                        </g>
                      </g>
                    ))}
                  </g>
                </g>

                <g className={`jrFinale${on(4)}`}>
                  <polygon className="spot" points="610,-300 700,-300 770,204 540,204" />
                  {[
                    [470, 70, 0],
                    [860, 40, 1],
                    [660, -40, 2],
                    [330, -10, 3],
                    [990, 120, 4],
                  ].map(([fx, fy, k]) => (
                    <g key={k} transform={`translate(${fx} ${fy})`}>
                      <g className="burst" style={{ "--k": k } as CSSProperties}>
                        {Array.from({ length: 12 }, (_, r) => (
                          <line key={r} x1={0} y1={14} x2={0} y2={44} transform={`rotate(${r * 30})`} />
                        ))}
                      </g>
                    </g>
                  ))}
                </g>

                {/* a name plate at each stop, for the wide shot at the end */}
                {PLATES.map(([px, py], i) => {
                  const label = `0${i + 1} ${steps[i].title}`;
                  const w = label.length * 8.6 + 28;
                  return (
                    <g key={i} className={`jrPlate${on(i)}`} transform={`translate(${px} ${py})`}>
                      <rect x={-w / 2} y={-14} width={w} height={28} rx={14} />
                      <text y={5} textAnchor="middle">
                        <tspan className="n">0{i + 1}</tspan> {steps[i].title}
                      </text>
                    </g>
                  );
                })}

                {/* her earlier selves stay where she was, at the size she was */}
                {ghosts.map((g, i) => (
                  <g
                    key={i}
                    className={`jrGhost${i < active ? " on" : ""}`}
                    transform={`translate(${g.x} ${g.y}) scale(${g.facing} 1) translate(${-g.size * ANCHOR[i ? 0 : BEGINNER][0]} ${-g.size * ANCHOR[i ? 0 : BEGINNER][1]})`}
                  >
                    <Sprite size={g.size} frame={i ? 0 : BEGINNER} />
                  </g>
                ))}
                <g ref={skater} className="jrSkater">
                  <svg width={0} height={0} overflow="hidden">
                    <image href={spin.src} width={CELL * 6} height={CELL * 6} />
                  </svg>
                </g>
                <g ref={tag} aria-hidden="true">
                  <g key={active} className="jrTag">
                    <rect x={-78} y={-40} width={156} height={40} rx={20} />
                    <text y={-13} textAnchor="middle">+ {steps[active].grow}</text>
                  </g>
                </g>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
