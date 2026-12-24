// Compose matched coach portraits: same canvas, eye line and head size,
// cutout subject on a brand card with the head breaking out over the top.
// usage: node compose.js <scratch> <outdir>
/* This standalone Node script uses CommonJS. */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharp = require("sharp");
const [S, OUT] = process.argv.slice(2);

const W = 900, H = 1050, CARD_TOP = 250, R = 36, EYE = 440, EAR = 380;
const FADE_A = 760, FADE_B = 1010;

const people = [
  {
    key: "seelam-lakshman", src: `${S}/lak.png`,
    eyeY: 400, earL: 385, earR: 880,
    card: ["#ffd25a", "#ffbd18", "#f39a1e"], ring: "#062e24", ringOp: 0.1,
    grade: { brightness: 1.0, saturation: 1.02 },
  },
  {
    key: "simhadri", src: `${S}/sim.png`,
    eyeY: 285, earL: 215, earR: 462,
    // drop the neighbour's sleeve at the right edge of the source
    erase: { left: 488, top: 500, width: 152, height: 141 },
    // source's blurred side strips leave straight cuts at the shoulders: feather them
    feather: { y: 640, a: 52, b: 150, c: 600, d: 682 },
    card: ["#0f4a3a", "#062e24", "#03201a"], ring: "#ffbd18", ringOp: 0.16,
    grade: { brightness: 1.06, saturation: 1.1 },
  },
];

const cardSvg = (p) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="${p.card[0]}"/>
      <stop offset="0.55" stop-color="${p.card[1]}"/>
      <stop offset="1" stop-color="${p.card[2]}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.32" r="0.55">
      <stop offset="0" stop-color="#fff" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="c"><rect x="0" y="${CARD_TOP}" width="${W}" height="${H - CARD_TOP}" rx="${R}"/></clipPath>
  </defs>
  <g clip-path="url(#c)">
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <g fill="none" stroke="${p.ring}" stroke-opacity="${p.ringOp}">
      <circle cx="${W / 2}" cy="${EYE + 40}" r="250" stroke-width="3"/>
      <circle cx="${W / 2}" cy="${EYE + 40}" r="340" stroke-width="3"/>
      <circle cx="${W / 2}" cy="${EYE + 40}" r="430" stroke-width="2"/>
      <circle cx="${W / 2}" cy="${EYE + 40}" r="520" stroke-width="2"/>
    </g>
  </g>
</svg>`;

// alpha mask: card area (rounded) plus everything above the card, so the
// head can break out of the top while sides/bottom stay inside the card
const keepSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="${H}" gradientUnits="userSpaceOnUse">
    <stop offset="${FADE_A / H}" stop-color="#fff"/>
    <stop offset="${FADE_B / H}" stop-color="#fff" stop-opacity="0"/>
  </linearGradient></defs>
  <rect x="0" y="0" width="${W}" height="${CARD_TOP + R}" fill="url(#f)"/>
  <rect x="0" y="${CARD_TOP}" width="${W}" height="${H - CARD_TOP}" rx="${R}" fill="url(#f)"/>
</svg>`;

(async () => {
  for (const p of people) {
    const s = EAR / (p.earR - p.earL);
    const meta = await sharp(p.src).metadata();
    let img = sharp(p.src);
    if (p.erase) {
      const hole = await sharp({ create: { width: p.erase.width, height: p.erase.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).png().toBuffer();
      img = sharp(await img.composite([{ input: hole, left: p.erase.left, top: p.erase.top, blend: "dest-out" }]).png().toBuffer());
    }
    // tighten the matte by a hair to kill the bright halo from the old background
    const rgba = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { data, info } = rgba;
    for (let i = 3; i < data.length; i += 4) {
      const a = data[i];
      data[i] = Math.max(0, Math.min(255, Math.round((a - 60) * (255 / 175))));
    }
    const sw = Math.round(meta.width * s), sh = Math.round(meta.height * s);
    let person = await sharp(data, { raw: info })
      .resize(sw, sh, { kernel: "lanczos3" })
      .modulate(p.grade)
      .sharpen({ sigma: s > 1 ? 0.9 : 0.5 })
      .png().toBuffer();

    const left = Math.round(W / 2 - ((p.earL + p.earR) / 2) * s);
    const top = Math.round(EYE - p.eyeY * s);

    // place the person on a transparent canvas the size of the frame
    const PAD = 2000;
    const big = await sharp({ create: { width: W + 2 * PAD, height: H + 2 * PAD, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: person, left: left + PAD, top: top + PAD }])
      .png().toBuffer();
    const placed = await sharp(big).extract({ left: PAD, top: PAD, width: W, height: H }).png().toBuffer();
    let placedF = placed;
    if (p.feather) {
      const f = p.feather;
      const fs = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="h" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="${f.a / W}" stop-color="#fff" stop-opacity="0"/><stop offset="${f.b / W}" stop-color="#fff"/><stop offset="${f.c / W}" stop-color="#fff"/><stop offset="${f.d / W}" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="${f.y}" fill="#fff"/><rect y="${f.y}" width="${W}" height="${H - f.y}" fill="url(#h)"/></svg>`;
      placedF = await sharp(placed).composite([{ input: Buffer.from(fs), blend: "dest-in" }]).png().toBuffer();
    }
    // clip: inside card + above it, with the bottom fade
    const clipped = await sharp(placedF).composite([{ input: Buffer.from(keepSvg), blend: "dest-in" }]).png().toBuffer();
    // soft contact shadow, only on the card
    const shadow = await sharp(clipped)
      .ensureAlpha().extractChannel("alpha")
      .blur(26).linear(0.22, 0).toBuffer();
    const shadowRgba = await sharp({ create: { width: W, height: H, channels: 3, background: "#000" } })
      .joinChannel(shadow).png().toBuffer();
    const cardOnly = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect x="0" y="${CARD_TOP}" width="${W}" height="${H - CARD_TOP}" rx="${R}" fill="#fff"/></svg>`;
    const shadowCard = await sharp(shadowRgba).composite([{ input: Buffer.from(cardOnly), blend: "dest-in" }]).png().toBuffer();

    const out = await sharp(Buffer.from(cardSvg(p)))
      .composite([
        { input: shadowCard, left: 0, top: 18, blend: "over" },
        { input: clipped, left: 0, top: 0 },
      ])
      .webp({ quality: 86, alphaQuality: 90, effort: 6 })
      .toFile(`${OUT}/${p.key}.webp`);
    console.log(p.key, `scale=${s.toFixed(3)}`, `at ${left},${top}`, out.size);
    await sharp(`${OUT}/${p.key}.webp`).flatten({ background: p.key === "simhadri" ? "#fff4e2" : "#062e24" }).jpeg().toFile(`${S}/${p.key}_preview.jpg`);
  }
})();
