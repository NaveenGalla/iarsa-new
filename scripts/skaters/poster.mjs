import sharp from "sharp";
import { readFileSync } from "node:fs";

// Combine the first pose and its forward gaze for the no-JS/loading state.
for (const name of ["artistic", "slalom"]) {
  const base = "public/routines/" + name + "/";
  const root = base + (process.argv[2] === "scroll" ? "scroll/" : "");
  const { scale, neck, poses } = JSON.parse(
    readFileSync(root + "poses.json", "utf8"),
  );
  const [x, y, angle] = poses[0];
  const frame =
    16 + Math.round(((angle - 0.86 * Math.sin(angle)) * 108) / (Math.PI * 2));
  const face = await sharp(base + "gaze.webp")
    .extract({
      left: (frame % 6) * 312,
      top: Math.floor(frame / 6) * 312,
      width: 312,
      height: 312,
    })
    .resize(Math.round(scale * 528))
    .png()
    .toBuffer();
  await sharp(root + "stride-0.webp")
    .extract({ left: 0, top: 0, width: 528, height: 528 })
    .composite([
      {
        input: face,
        left: Math.round((x - scale * 0.5) * 528),
        top: Math.round((y - scale * (0.5 + neck)) * 528),
      },
    ])
    .webp({ quality: 94 })
    .toFile(root + "still.webp");
}
