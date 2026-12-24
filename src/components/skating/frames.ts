import { basePath } from "@/shared/site-url";
import artisticSequence from "../../../public/routines/artistic/scroll/poses.json";
import slalomSequence from "../../../public/routines/slalom/scroll/poses.json";

const tau = Math.PI * 2;
const stride = 12;

export async function frames(
  canvas: HTMLCanvasElement,
  artistic: boolean,
  signal: AbortSignal,
  repaint: () => void,
) {
  const root = basePath + "/routines/" + (artistic ? "artistic" : "slalom") + "/";
  const ctx = canvas.getContext("2d")!;
  const { connection, deviceMemory = 8 } = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  // Half-size art is only for slow connections and very small devices. Screen
  // width and core count say nothing about either: iPhones report few cores.
  const compact =
    !!connection?.saveData ||
    ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "") ||
    deviceMemory <= 2;
  const phone = !compact && matchMedia("(max-width: 600px)").matches;
  const cols = compact ? 2 : 4;
  // Bundle the anchors with their sheet revision, including on client navigation.
  const { poses, scale, neck, cycleDistance, revision } = artistic
    ? artisticSequence
    : slalomSequence;
  const pages = poses.length / stride;
  const blobs = new Map<string, Blob>();
  const decoded = new Map<string, ImageBitmap>();
  const pending = new Map<string, AbortController>();
  const failures = new Map<string, number>();
  let retry = 0;
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(retry);
      pending.forEach((c) => c.abort());
      decoded.forEach((b) => b.close());
      decoded.clear();
    },
    { once: true },
  );
  function load(key: string) {
    if (
      decoded.has(key) ||
      pending.has(key) ||
      signal.aborted ||
      performance.now() < (failures.get(key) ?? 0)
    )
      return;
    const controller = new AbortController();
    pending.set(key, controller);
    const url =
      root +
      (key.startsWith("stride-") ? "scroll/" : "") +
      (compact ? "lite/" : phone ? "phone/" : "") +
      key +
      ".webp?v=" +
      revision;
    const cached = blobs.get(key);
    const source = cached
      ? Promise.resolve(cached)
      : fetch(url, { signal: controller.signal, cache: "default" }).then(
          (res) => {
            if (!res.ok) throw Error(key);
            return res.blob();
          },
        );
    source
      .then((blob) => {
        if (controller.signal.aborted) return;
        blobs.set(key, blob);
        return createImageBitmap(blob);
      })
      .then((bitmap) => {
        if (!bitmap) return;
        if (controller.signal.aborted) bitmap.close();
        else {
          decoded.set(key, bitmap);
          failures.delete(key);
          repaint();
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        blobs.delete(key);
        failures.set(key, performance.now() + 1500);
        clearTimeout(retry);
        retry = window.setTimeout(repaint, 1550);
      })
      .finally(() => {
        if (pending.get(key) === controller) pending.delete(key);
      });
  }
  // Keep compressed sheets for repeat laps, and decode just the current and adjacent sheets.
  function prepare(page: number) {
    const distant = (key: string) => {
      const delta = Math.abs(Number(key.slice(7)) - page);
      return key.startsWith("stride-") && Math.min(delta, pages - delta) > 1;
    };
    pending.forEach((controller, key) => {
      if (distant(key)) {
        controller.abort();
        pending.delete(key);
      }
    });
    decoded.forEach((bitmap, key) => {
      if (distant(key)) {
        bitmap.close();
        decoded.delete(key);
      }
    });
    load("stride-" + page);
    load("gaze");
    if (artistic && page >= 8 && page <= 14) load("turn");
    load("stride-" + ((page + pages - 1) % pages));
    load("stride-" + ((page + 1) % pages));
  }
  function resize() {
    const size = Math.min(
      compact ? 352 : phone ? 960 : 528,
      Math.round(
        Math.min(canvas.clientWidth, canvas.clientHeight) *
          Math.min(phone ? 3 : 2, devicePixelRatio),
      ),
    );
    if (canvas.width === size && canvas.height === size) return;
    canvas.width = canvas.height = size;
    ctx.setTransform(size, 0, 0, size, 0, 0);
    ctx.imageSmoothingQuality = "high";
  }
  const layer = document.createElement("canvas");
  layer.width = layer.height = compact ? 156 : 312;
  const face = layer.getContext("2d")!;
  face.scale(layer.width / 312, layer.height / 312);
  face.globalCompositeOperation = "lighter";
  function view(
    key: string,
    id: number,
    weight: number,
    shiftX = 0,
    shiftY = 0,
  ) {
    if (weight <= 0) return;
    const bitmap = decoded.get(key)!;
    const cols = key === "turn" ? 9 : 6;
    face.globalAlpha = weight;
    const side = bitmap.width / cols;
    face.drawImage(
      bitmap,
      (id % cols) * side,
      Math.floor(id / cols) * side,
      side,
      side,
      shiftX,
      shiftY,
      312,
      312,
    );
  }
  let previousAngle = Infinity,
    previousPitch = Infinity,
    previousBlink = -1,
    previousCount = 0;
  function paintFace(angle: number, pitch: number, blink: number) {
    // Reuse the portrait while the skater travels under a stationary gaze.
    if (
      Math.abs(angle - previousAngle) < 0.0003 &&
      Math.abs(pitch - previousPitch) < 0.001 &&
      blink === previousBlink &&
      previousCount === decoded.size
    )
      return;
    previousAngle = angle;
    previousPitch = pitch;
    previousBlink = blink;
    previousCount = decoded.size;
    face.clearRect(0, 0, 312, 312);
    const frame = ((angle / tau) * 108 + 216) % 108;
    const lower = Math.floor(frame),
      f = frame - lower;
    const levels = pitch < 0 ? ["gaze", "up", "high"] : ["gaze", "down", "low"];
    const level = Math.min(
      2 * Math.abs(pitch),
      decoded.has(levels[1]) ? (decoded.has(levels[2]) ? 2 : 1) : 0,
    );
    const base = Math.min(1, Math.floor(level));
    // Align the eyes of neighbouring projections before blending. A change
    // in pitch moves the eye plane about 4px per row in a 312px head frame.
    for (let i = 0; i < 2; i++) {
      const id = (lower + i) % 108,
        amount = i ? f : 1 - f;
      if (id > 16 && id < 92) {
        if (decoded.has("turn")) view("turn", id - 17, amount);
        else view("gaze", id < 54 ? 32 : 0, amount);
        continue;
      }
      const k = id <= 16 ? id + 16 : id - 92;
      const dx = 2.5 * (f - i) * Math.cos(angle);
      const shut = decoded.has("blink") ? blink : 0;
      for (let j = 0; j < 2; j++) {
        const row = base + j;
        const weight = j ? level - base : 1 - (level - base);
        view(
          levels[row],
          k,
          amount * weight * (1 - shut),
          dx,
          3.6 * (level - row) * Math.sign(pitch),
        );
      }
      view("blink", k, amount * shut, dx, 3.6 * level * Math.sign(pitch));
    }
  }
  function oval(x: number, y: number, w: number, h: number, opacity: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, "rgba(31,18,12," + opacity + ")");
    shade.addColorStop(1, "rgba(31,18,12,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // Follow the wheels across the seam in either direction of travel.
  function tracks(id: number, direction: number) {
    const [, , , , , , , , , distance] = poses[id];
    ctx.lineCap = "round";
    if (artistic) {
      ctx.strokeStyle = "rgba(255,255,255,.54)";
      ctx.lineWidth = 0.003;
      for (const radius of [0.34, 0.44, 0.46]) {
        ctx.beginPath();
        ctx.ellipse(0.5, 0.902, radius, radius * 0.156, 0, 0, tau);
        ctx.stroke();
      }
      ctx.lineWidth = 0.008;
      ctx.strokeStyle = "#ffffffce";
      ctx.beginPath();
      ctx.ellipse(
        0.5,
        0.902,
        0.44,
        0.44 * 0.156,
        0,
        (tau * id) / poses.length - 1.5,
        (tau * id) / poses.length,
      );
      ctx.stroke();
    }
    for (const j of artistic ? [3] : [3, 6]) {
      ctx.beginPath();
      for (let age = artistic ? 60 : 38; age >= 0; age--) {
        const n = id - age * direction;
        const p = poses[(n + poses.length) % poses.length];
        const dz =
          (p[9] + Math.floor(n / poses.length) * cycleDistance - distance) /
          2.47;
        ctx.lineTo(
          p[j] + dz * Math.sin(0.59),
          p[j + 1] + dz * Math.cos(0.59) * Math.sin(0.19),
        );
      }
      ctx.lineWidth = 0.012;
      ctx.strokeStyle = artistic ? "#d05e3666" : "#19776b59";
      ctx.stroke();
      ctx.lineWidth = 0.005;
      ctx.strokeStyle = "#fffc";
      ctx.stroke();
    }
  }
  const step = compact ? 2 : 1;
  function poseIndex(progress: number) {
    return Math.floor((progress * poses.length) / step) * step;
  }
  // The square frame is centered inside the responsive canvas. Aim from the
  // moving eye line above this pose's neck, not the center of the card.
  function follow(progress: number, target: DOMRect) {
    const [x, y] = poses[poseIndex(progress)];
    const rect = canvas.getBoundingClientRect();
    const side = Math.min(rect.width, rect.height);
    const dx =
      target.left +
      target.width / 2 -
      rect.left -
      rect.width / 2 -
      (x - 0.5) * side;
    const dy =
      target.top +
      target.height / 2 -
      rect.top -
      rect.height / 2 -
      (y - 0.5 - 0.1) * side;
    return {
      x: Math.tanh(dx / (side * 0.27 + Math.abs(dy) * 0.36)),
      y: Math.tanh(dy / (side * 0.38 + Math.abs(dx) * 0.25)),
    };
  }
  function draw(
    progress: number,
    x: number,
    y: number,
    blink: number,
    direction: number,
    tracking = false,
  ) {
    const id = poseIndex(progress);
    const page = Math.floor(id / stride);
    prepare(page);
    const body = decoded.get("stride-" + page);
    const pose = poses[id];
    const yaw = pose[2];
    const facing = Math.min(1, Math.max(0, (Math.cos(yaw) + 0.15) * 1.3));
    const gaze = yaw - 0.86 * Math.sin(yaw) + 0.65 * x * facing;
    if (
      !body ||
      !decoded.has("gaze") ||
      (Math.cos(gaze) < 0.61 && !decoded.has("turn"))
    )
      return false;
    if (Math.abs(y) > 0.04) load(y < 0 ? "up" : "down");
    if (tracking && Math.abs(y) > 0.58) load(y < 0 ? "high" : "low");
    if (blink) load("blink");
    paintFace(gaze, y * (tracking ? 0.86 : 0.48) * facing, blink);
    ctx.clearRect(0, 0, 1, 1);
    tracks(id, direction);
    oval((pose[3] + pose[6]) / 2, artistic ? 0.901 : 0.87, 0.27, 0.045, 0.18);
    for (const j of [3, 6])
      oval(pose[j], pose[j + 1], 0.085, 0.022, 0.49 * pose[j + 2]);
    const side = body.width / cols;
    const cell = (id % stride) / step;
    ctx.drawImage(
      body,
      (cell % cols) * side,
      Math.floor(cell / cols) * side,
      side,
      side,
      0,
      0,
      1,
      1,
    );
    ctx.drawImage(
      layer,
      pose[0] - scale * 0.5,
      pose[1] - scale * (0.5 + neck),
      scale,
      scale,
    );
    canvas.dataset.pose = String(id);
    return true;
  }
  load("stride-0");
  load("gaze");
  return { resize, draw, compact, follow };
}
