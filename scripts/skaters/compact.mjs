import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// Keep the same timeline and sheet boundaries, sampling alternate poses.
for (const name of ["artistic", "slalom"]) {
  const root =
    "public/routines/" +
    name +
    (process.argv[2] === "scroll" ? "/scroll/" : "/");
  mkdirSync(root + "lite", { recursive: true });
  for (const file of readdirSync(root)) {
    if (!file.endsWith(".webp") || file === "still.webp") continue;
    const source = sharp(root + file);
    const dest = root + "lite/" + file;
    if (!file.startsWith("stride-")) {
      await source
        .resize((file === "turn.webp" ? 9 : 6) * 156)
        .webp({ quality: 86 })
        .toFile(dest);
      continue;
    }
    const side = 352;
    const tiles = [];
    const { data, info } = await source
      .resize(4 * side)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (let i = 0; i < 6; i++) {
      const left = (i % 2) * side,
        top = Math.floor(i / 2) * side;
      const input = await sharp(data, { raw: info })
        .extract({ left: left * 2, top, width: side, height: side })
        .png()
        .toBuffer();
      tiles.push({ input, left, top });
    }
    await sharp({
      create: {
        width: 2 * side,
        height: 3 * side,
        channels: 4,
        background: "#0000",
      },
    })
      .composite(tiles)
      .webp({ quality: 82 })
      .toFile(dest);
  }

  if (process.argv[2] === "scroll") await verifySequence(root);
}

// A new pose table must never reuse sheets from an earlier choreography.
async function verifySequence(root) {
  const file = root + "poses.json";
  const sequence = JSON.parse(readFileSync(file, "utf8"));
  const hash = createHash("sha256").update(JSON.stringify(sequence.poses));
  for (let page = 0; page < sequence.poses.length / 12; page++) {
    for (const compact of [false, true]) {
      const path = root + (compact ? "lite/" : "") + "stride-" + page + ".webp";
      const bytes = readFileSync(path);
      hash.update(bytes);
      const { data, info } = await sharp(bytes)
        .extractChannel("alpha")
        .raw()
        .toBuffer({ resolveWithObject: true });
      const cols = compact ? 2 : 4;
      const side = info.width / cols;
      for (let cell = 0; cell < cols * 3; cell++) {
        const id = 12 * page + cell * (compact ? 2 : 1);
        const [x, y] = sequence.poses[id];
        const px = Math.floor((x + (cell % cols)) * side);
        const py = Math.floor((y + Math.floor(cell / cols)) * side);
        if (!(data[py * info.width + px] >= 230))
          throw Error(path + " has no neck at pose " + id);
      }
    }
  }
  sequence.revision = hash.digest("hex").slice(0, 16);
  writeFileSync(file, JSON.stringify(sequence));
}
