// Run from iarsa-new. Rendering is a one-time asset build, not part of Next.
import { createJiti } from "jiti";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  rmSync,
  writeFileSync,
  mkdtempSync,
  existsSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import sharp from "sharp";
import { Matrix4, Matrix3, Vector3, Group } from "three";
const jiti = createJiti(import.meta.url);
const { buildSkater } = jiti("../../src/components/skating/model.ts");
const { spin, weave, smooth, count, spacing } = jiti(
  "../../src/components/skating/movement.ts",
);
const { addCone } = jiti("../../src/components/skating/rink.ts");
const temp = mkdtempSync(tmpdir() + "/skate-");
const bin = temp + "/shade";
const mac =
  "/Applications/Xcode.app/Contents/Developer/Platforms/MacOSX.platform/Developer/SDKs/MacOSX.sdk";
const built = spawnSync(
  "clang++",
  [
    ...(existsSync(mac) ? ["-isysroot", mac] : []),
    "-O3",
    "-std=c++17",
    "scripts/skaters/shade.cpp",
    "-o",
    bin,
  ],
  { stdio: "inherit" },
);
if (built.status) throw new Error("Renderer compilation failed");
const art = process.argv[2] === "artistic";
const scroll = process.argv[3] === "scroll";
const out =
  "public/routines/" +
  (art ? "artistic" : "slalom") +
  (scroll ? "/scroll" : "");
mkdirSync(out, { recursive: true });
const actor = buildSkater(art);
const body = new Group();
body.add(actor.root);
const head = actor.head;
const joint = head.position.clone();
actor.body.remove(head);
head.position.set(0, 0, 0);
const cones = [];
if (!art)
  for (let i = -3; i <= (scroll ? 11 : 5); i++)
    cones.push(addCone(body, spacing * i));
const TAU = Math.PI * 2;
const bodyCount = scroll ? 192 : art ? 288 : 132;
const stageWidth = 2.47,
  portraitWidth = 1.44,
  neck = 0.265;
const camera = new Matrix4()
  .makeRotationX(art ? 0.156 : scroll ? 0.19 : 0.264)
  .multiply(new Matrix4().makeRotationY(art ? 0 : 0.59));
const world = new Matrix4()
  .makeTranslation(
    0.5,
    0.5 - (art ? 1.01 : scroll ? 0.89 : 0.929) / stageWidth,
    0,
  )
  .multiply(
    new Matrix4().makeScale(1 / stageWidth, 1 / stageWidth, 1 / stageWidth),
  )
  .multiply(camera);
const local = new Matrix4()
  .makeTranslation(0.5, 0.5 - neck / portraitWidth, 0)
  .multiply(
    new Matrix4().makeScale(
      1 / portraitWidth,
      1 / portraitWidth,
      1 / portraitWidth,
    ),
  );
function bytes(array) {
  return Buffer.from(array.buffer, array.byteOffset, array.byteLength);
}
function render(root, projection, side) {
  root.updateMatrixWorld(true);
  const stream = [];
  root.traverseVisible((m) => {
    if (!m.isMesh) return;
    const geo = m.geometry,
      { position, normal, color } = geo.attributes;
    const mat = new Matrix4().multiplyMatrices(projection, m.matrixWorld);
    const norm = new Matrix3().getNormalMatrix(mat);
    const v = new Vector3(),
      n = new Vector3();
    const vertices = new Float32Array(position.count * 9);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      if (m.morphTargetInfluences)
        v.lerp(
          new Vector3().fromBufferAttribute(geo.morphAttributes.position[0], i),
          m.morphTargetInfluences[0],
        );
      v.applyMatrix4(mat).toArray(vertices, i * 9);
      n.fromBufferAttribute(normal, i)
        .applyNormalMatrix(norm)
        .toArray(vertices, i * 9 + 3);
      if (color)
        vertices.set(color.array.subarray(i * 3, i * 3 + 3), i * 9 + 6);
      else m.material.color.toArray(vertices, i * 9 + 6);
    }
    const indices = Uint32Array.from(geo.index.array);
    stream.push(
      bytes(Uint32Array.of(position.count, indices.length)),
      bytes(vertices),
      bytes(indices),
    );
  });
  const w = side * 2;
  const result = spawnSync(bin, [String(w)], {
    input: Buffer.concat(stream),
    maxBuffer: w * w * 5,
  });
  if (result.status !== 0) throw Error(String(result.error ?? result.stderr));
  return sharp(result.stdout, {
    raw: { width: w, height: w, channels: 4 },
  }).resize(side, side);
}
const poses = [];
function movement(i, side = 528) {
  const t = i / bodyCount;
  let travel = 0;
  let yaw = 0;
  if (art && scroll) {
    spin(actor, t, true, t);
    const turn = smooth(0.57, 0.86, t);
    yaw = -0.32 + 1.42 * smooth(0.09, 0.53, t) + (TAU - 1.42) * turn;
    actor.root.rotation.y = yaw;
    // Close the glide on the same edge and velocity after the spin.
    actor.root.position.x = -0.17 * Math.cos(TAU * t);
    actor.root.position.z = 0.28 * Math.sin(TAU * t);
  } else if (art) {
    spin(actor, t, true);
    // Ease from a long, open glide into one complete rotation on the front axle.
    const turn = smooth(0.205, 0.795, t);
    yaw = TAU * turn - 0.78 * Math.cos(TAU * t);
    actor.root.rotation.y = yaw;
    actor.root.position.x = 0.17 * Math.sin(TAU * t);
    actor.root.position.z = 0.095 * Math.cos(TAU * t);
  } else {
    // Six cone spacings give three full waves, including the wrap.
    const gates = scroll ? 6 * t : 2 * t;
    const d = weave(
      actor,
      (gates + 0.65) / (count + 0.3),
      scroll ? t : undefined,
    );
    travel = d;
    actor.root.position.z = 0;
    cones.forEach((cone, k) => {
      cone.position.z = (k - 3) * spacing - d;
      cone.visible = scroll
        ? Math.abs(cone.position.z) < 2
        : Math.abs(cone.position.z) < 2.98;
      if (scroll)
        cone.scale.setScalar(1 - smooth(1.46, 2.0, Math.abs(cone.position.z)));
    });
  }
  body.updateMatrixWorld(true);
  const p = joint
    .clone()
    .applyMatrix4(actor.body.matrixWorld)
    .applyMatrix4(world);
  const feet = actor.limbs.map(({ foot }) => {
    const point = foot.getWorldPosition(new Vector3());
    const opacity = 1 - smooth(0.17, 0.4, point.y);
    point.y = 0;
    point.applyMatrix4(world);
    return [point.x, 1 - point.y, opacity];
  });
  poses[i] = [
    p.x,
    1 - p.y,
    art ? yaw : 0,
    ...feet.flat(),
    ...(scroll ? [travel] : []),
  ].map((v) => +v.toFixed(5));
  return render(body, world, side);
}
function expression(i) {
  // 108 angles around the skater, plus up, down and closed-eye rows.
  const row = Math.floor(i / 108);
  const angle = ((i % 108) * TAU) / 108;
  const side = Math.sin(angle),
    tilt = [0, -0.5, 0.5, 0, -1, 1][row];
  const x = Math.max(-1, Math.min(1, side * 1.54));
  head.rotation.set(0.045 + 0.132 * tilt, angle, -0.065 * side, "YXZ");
  actor.tail.rotation.set(-0.14, -0.59 - 0.26 * side, 0.055 * x);
  actor.look(
    x,
    tilt,
    row === 3 ? 1 : 0,
    0.4 + 0.35 * Math.abs(side) + 0.08 * tilt,
  );
  return render(head, local, process.argv[3] === "portrait" ? 416 : 312);
}
async function atlas(key, ids, cols, side, fn) {
  const files = [];
  for (let i = 0; i < ids.length; i++) {
    const input = await fn(ids[i]).raw().toBuffer();
    files.push({
      input,
      raw: { width: side, height: side, channels: 4 },
      left: (i % cols) * side,
      top: Math.floor(i / cols) * side,
    });
  }
  await sharp({
    create: {
      width: side * cols,
      height: side * Math.ceil(ids.length / cols),
      channels: 4,
      background: "#0000",
    },
  })
    .composite(files)
    .webp({
      quality: scroll ? 84 : 92,
      alphaQuality: 95,
      effort: 4,
      smartSubsample: true,
    })
    .toFile(out + "/" + key + ".webp");
}
const series = (n, f) => Array.from({ length: n }, (_, i) => f(i));
if (process.argv[3] === "portrait") {
  // Only retain the occupied band of each projected head.
  mkdirSync(out + "/portrait", { recursive: true });
  for (const [row, name] of [
    "gaze",
    "up",
    "down",
    "blink",
    "high",
    "low",
    "turn",
  ].entries()) {
    const turn = name === "turn";
    if (turn && !art) continue;
    const width = turn ? 416 : art ? 336 : 264,
      height = 232,
      left = turn ? 0 : art ? 80 : 76,
      top = 76;
    const cols = turn ? 9 : 6,
      tiles = [];
    for (let k = 0; k < (turn ? 75 : 33); k++) {
      const id = turn ? k + 17 : row * 108 + ((k - 16 + 108) % 108);
      const input = await expression(id)
        .extract({ left, top, width, height })
        .png()
        .toBuffer();
      tiles.push({
        input,
        left: (k % cols) * width,
        top: Math.floor(k / cols) * height,
      });
    }
    await sharp({
      create: {
        width: cols * width,
        height: height * Math.ceil(tiles.length / cols),
        channels: 4,
        background: "#0000",
      },
    })
      .composite(tiles)
      .webp({ quality: 93, smartSubsample: true })
      .toFile(out + "/portrait/" + name + ".webp");
    console.log(out, name);
  }
} else if (process.argv[3] === "film") {
  const frames = temp + "/frames";
  mkdirSync(frames);
  for (let i = 0; i < bodyCount; i++) {
    await movement(i, 768)
      .png({ compressionLevel: 1 })
      .toFile(frames + "/" + i + ".png");
    if (i % 48 === 0) console.log(out, i);
  }
  const video = spawnSync(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-framerate",
      "60",
      "-i",
      frames + "/%d.png",
      "-an",
      "-c:v",
      "libvpx-vp9",
      "-pix_fmt",
      "yuva420p",
      "-auto-alt-ref",
      "0",
      "-row-mt",
      "1",
      "-threads",
      "4",
      "-cpu-used",
      "3",
      "-crf",
      "29",
      "-b:v",
      "0",
      "-g",
      "120",
      out + "/glide.webm",
    ],
    { stdio: "inherit" },
  );
  if (video.status !== 0) throw Error("Install ffmpeg with libvpx-vp9");
  rmSync(frames, { recursive: true });
} else if (process.argv[3] === "test") {
  await movement(0)
    .png()
    .toFile(temp + "-body.png");
  await expression(0)
    .png()
    .toFile(temp + "-face.png");
  console.log(temp, poses);
} else {
  if (process.argv[3] !== "heads") {
    for (let i = 0; i < bodyCount; i += 12) {
      await atlas(
        "stride-" + i / 12,
        series(12, (k) => i + k),
        4,
        528,
        movement,
      );
      console.log(out, "stride", i);
    }
    writeFileSync(
      out + "/poses.json",
      JSON.stringify({
        scale: portraitWidth / stageWidth,
        neck: neck / portraitWidth,
        ...(scroll ? { cycleDistance: art ? 0 : 6 * spacing } : {}),
        poses,
      }),
    );
  }
  if (!scroll && process.argv[3] !== "body") {
    for (let row = 0; row < 6; row++) {
      await atlas(
        ["gaze", "up", "down", "blink", "high", "low"][row],
        series(33, (k) => row * 108 + ((k - 16 + 108) % 108)),
        6,
        312,
        expression,
      );
      console.log(out, "face", row);
    }
    if (art)
      await atlas(
        "turn",
        series(75, (k) => k + 17),
        9,
        312,
        expression,
      );
  }
}
unlinkSync(bin);
rmdirSync(temp);
