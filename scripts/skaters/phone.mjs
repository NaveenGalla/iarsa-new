import sharp from "sharp";
import { mkdirSync, readdirSync } from "node:fs";

// Phones show every pose at full size, in files light enough for mobile data.
const jobs = [];
for (const name of ["artistic", "slalom"]) {
  for (const [folder, wanted] of [
    ["", /^(gaze|up|high|down|low|blink|turn)\.webp$/],
    ["scroll/", /^stride-\d+\.webp$/],
  ]) {
    const root = "public/routines/" + name + "/" + folder;
    mkdirSync(root + "phone", { recursive: true });
    for (const file of readdirSync(root).filter((f) => wanted.test(f)))
      jobs.push([root + file, root + "phone/" + file]);
  }
}
async function work() {
  for (let job; (job = jobs.pop()); )
    await sharp(job[0])
      .webp({ quality: 74, alphaQuality: 85, effort: 5 })
      .toFile(job[1]);
}
await Promise.all([work(), work(), work(), work()]);
