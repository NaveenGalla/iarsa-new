import { Group, Vector3 } from "three";
import { type Skater, vec } from "./model";
const { sin, cos, PI } = Math;
const up = vec(0, 1, 0);
export function smooth(a: number, b: number, t: number) {
  const f = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
}
function bone(node: Group, start: Vector3, end: Vector3, length: number) {
  const d = end.clone().sub(start);
  node.position.copy(start);
  node.scale.y = d.length() / length;
  node.quaternion.setFromUnitVectors(up, d.normalize());
}
function leg(
  rig: Skater["limbs"][number],
  hip: Vector3,
  ankle: Vector3,
  pole: Vector3,
) {
  const axis = ankle.clone().sub(hip);
  const half = axis.length() / 2;
  axis.normalize();
  // Intersection of the femur and tibia spheres in the knee's bend plane.
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  const knee = hip
    .clone()
    .lerp(ankle, 0.5)
    .addScaledVector(pole, Math.sqrt(Math.max(0.0003, 0.412 ** 2 - half ** 2)));
  bone(rig.thigh, hip, knee, 0.412);
  bone(rig.shin, knee, ankle, 0.412);
  rig.foot.position.copy(ankle);
  return knee;
}
function arm(
  rig: Skater["limbs"][number],
  shoulder: Vector3,
  dir: Vector3,
  fore: Vector3,
) {
  const elbow = shoulder.clone().addScaledVector(dir.normalize(), 0.287);
  bone(rig.upper, shoulder, elbow, 0.287);
  bone(
    rig.lower,
    elbow,
    elbow.clone().addScaledVector(fore.normalize(), 0.25),
    0.25,
  );
}
function joint(skater: Skater, x: number, y: number, z: number) {
  return vec(x, y, z)
    .applyQuaternion(skater.body.quaternion)
    .add(skater.pelvis.position);
}
// Integral of smoothstep. Angular speed rises continuously as the limbs fold in.
function ramp(t: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return (b - a) * (u ** 3 - 0.5 * u ** 4) + Math.max(0, t - b);
}
export function spin(r: Skater, t: number, glide = false, routine?: number) {
  let tuck = smooth(0.12, 0.42, t) - smooth(0.65, 0.94, t);
  let spiral = 1 - smooth(0.02, 0.33, t) + smooth(0.72, 0.98, t);
  const u = routine ?? 0;
  const push = smooth(0.09, 0.16, u) - smooth(0.16, 0.31, u);
  const land = smooth(0.81, 0.88, u) - smooth(0.88, 0.96, u);
  if (routine !== undefined) {
    spiral = smooth(0.32, 0.54, u) - smooth(0.56, 0.69, u);
    tuck = smooth(0.57, 0.71, u) - smooth(0.77, 0.88, u);
  }
  // Three complete rotations. The integrated tuck has area 0.525.
  const turns =
    0.85 * t + (2.15 / 0.525) * (ramp(t, 0.12, 0.42) - ramp(t, 0.65, 0.94));
  const dip =
    routine === undefined
      ? 0.048 * Math.sin(t * PI * 2) ** 4
      : 0.055 * push + 0.07 * land;
  const yaw = 1.26 + 2 * PI * turns;
  r.root.rotation.y = yaw;
  r.body.rotation.set(
    0.045 +
      0.26 * push +
      0.18 * land +
      spiral * (routine !== undefined ? 0.74 : glide ? 0.48 : 0.88),
    -0.14 + 0.22 * tuck,
    -0.05 - 0.07 * spiral,
  );
  r.head.rotation.set(-0.06 - 0.65 * spiral, 0.16 * sin(yaw) - 0.17, 0.04);
  r.tail.rotation.set(
    -0.64 + 0.81 * tuck + 0.46 * spiral,
    0.45 + 0.78 * tuck,
    0.12 * sin(yaw * 2),
  );
  // Put the support point under the front axle. Ankle rises with the heel.
  const pitch = 0.02 + 0.18 * tuck;
  const stance = vec(0, 0.034, 0).add(
    vec(0, 0.126, -0.13).applyAxisAngle(vec(1, 0, 0), pitch),
  );
  r.pelvis.position
    .copy(stance)
    .add(vec(0.038, 0.806 - dip, 0.05 - 0.105 * spiral));
  for (const limb of r.limbs) {
    const { s, foot } = limb;
    const hip = r.pelvis.position.clone().add(vec(0.085 * s, 0, 0));
    if (s < 0) {
      foot.rotation.set(pitch, 0, 0);
      leg(limb, hip, stance, vec(-0.16, 0, 1));
    } else {
      // Extended spiral, then a bent free knee with the boot drawn up to the calf.
      const raised = hip
        .clone()
        .add(
          vec(
            0.12 - 0.19 * tuck,
            -0.64 + 0.61 * spiral + 0.277 * tuck,
            -0.47 - 0.333 * spiral + 0.43 * tuck,
          ),
        );
      const knee = leg(limb, hip, raised, vec(0.26 + 0.48 * tuck, 0.1, 1));
      r.drape(knee.clone().sub(hip).normalize(), tuck);
      // Keep the high cuff aligned to the lower leg even as the knee folds.
      foot.quaternion.setFromUnitVectors(up, knee.sub(raised).normalize());
      foot.rotateX(0.18);

      foot.rotateY(-0.25 * tuck);
    }
    const start = joint(r, 0.18 * s, 0.402, 0);
    // Let the trailing arm counterbalance the free leg. Draw the forearms
    // across the chest at different heights, keeping the hands below the face.
    if (routine !== undefined) {
      const finish = smooth(0.84, 0.91, u) - smooth(0.91, 1, u);

      const reach = s > 0 ? 0.7 * spiral + 0.95 * finish : 0.18 * spiral;
      arm(
        limb,
        start,
        vec(s, 0.03 + reach - 0.4 * push, (1.55 * spiral - 0.35) * s).lerp(
          vec(s * 0.33, -0.81, 0.55),
          tuck,
        ),
        vec(s, 0.14 + reach - 0.5 * push, (1.6 * spiral - 0.24) * s).lerp(
          vec(-s, 0.46 + s * 0.19, 0.18),
          tuck,
        ),
      );
      continue;
    }
    if (glide) {
      // Keep shoulders open and reach along the diagonal of the skating edge.
      arm(
        limb,
        start,
        vec(s, 0.04 - 0.16 * s, -0.22 * s).lerp(
          vec(s * 0.33, -0.81, 0.55),
          tuck,
        ),
        vec(s, 0.14 - 0.08 * s, -0.34 * s).lerp(
          vec(-s, 0.46 + s * 0.19, 0.18),
          tuck,
        ),
      );
      continue;
    }
    const high = s > 0 ? 1 : -0.35;
    const upper = vec(
      s,
      0.055 + high * 0.4 * spiral,
      0.13 + high * 0.96 * spiral,
    ).lerp(vec(s * 0.29, -0.78, 0.61), tuck);
    const lower = vec(
      s,
      0.14 + high * 0.43 * spiral,
      0.18 + high * 1.12 * spiral,
    ).lerp(vec(-s, 0.55 + s * 0.18, 0.19), tuck);
    arm(limb, start, upper, lower);
  }
  r.wheels.forEach(
    (wheel, i) => (wheel.rotation.x = yaw * (i % 2 === 0 ? 1.38 : -1.38)),
  );
}
export const spacing = 1.38;
export const count = 7;
const frequency = PI / spacing;
export function weave(r: Skater, t: number, routine?: number) {
  // World-space lane. Cones sit at every half period and the camera tracks Z.
  const distance = (t * (count + 0.3) - 0.65) * spacing;
  const phase = distance * frequency;
  const u = routine ?? 0;
  const snake = smooth(0.31, 0.38, u) - smooth(0.55, 0.61, u);
  const cross = smooth(0.52, 0.61, u) - smooth(0.78, 0.85, u);
  const bank = cos(phase);
  const swing = sin(phase);
  r.root.position.z = distance;
  r.pelvis.position.set(
    0.158 * bank * (1 - cross),
    0.837 - 0.048 * swing * swing,
    -0.061,
  );
  r.body.rotation.set(
    0.47 + 0.115 * swing * swing,
    0.32 * swing,
    0.29 * bank * (1 - cross),
    "ZXY",
  );
  r.head.rotation.set(-0.44, -0.46 * swing - 0.16 * bank, -0.24 * bank);
  for (const limb of r.limbs) {
    const { s, foot } = limb;
    const dz =
      s * (routine === undefined ? 0.122 : 0.225 * snake + 0.19 * cross);
    // Fish uses parallel tracks. Snake follows one centreline with staggered
    // feet. In cross, the two tracks exchange sides between successive cones.
    const angle = phase + frequency * dz;
    const width = 0.385;
    const x =
      (1 - cross) * (width * cos(angle) + s * 0.111 * (1 - snake)) +
      cross * s * 0.34 * bank;
    const heading = Math.atan(
      -frequency *
        ((1 - cross) * width * sin(angle) + cross * s * 0.34 * swing),
    );
    const lean = 0.235 * cos(angle) * (1 - cross + cross * s);
    foot.rotation.set(0, heading, lean, "YXZ");
    const ankle = vec(x, 0.04, dz).add(
      vec(0, 0.12, 0).applyQuaternion(foot.quaternion),
    );
    const hip = r.pelvis.position
      .clone()
      .add(vec(0.092 * s, 0, 0.03 * s * swing));
    leg(limb, hip, ankle, vec(s * 0.21 - 0.44 * swing - 0.39 * bank, 0, 1));
    const start = joint(r, 0.181 * s, 0.4, 0);
    const drive = s * sin(phase + 0.32);
    arm(
      limb,
      start,
      vec(s * (0.76 + 0.19 * s * bank), -0.65 + 0.24 * s * bank, -drive - 0.38),
      vec(s * (0.42 + 0.43 * drive), -0.13 - 0.39 * drive, 0.62 - drive),
    );
  }
  // Numerical approximation of arc length for the turning wheels.
  r.wheels.forEach(
    (w, i) =>
      (w.rotation.x =
        (distance * 1.17 - 0.04 * sin(2 * phase) + i * 0.014) / 0.04),
  );
  return distance;
}
/**
 * Rolling pose for the arcade. The feet stay under the root, so what the
 * player sees is where the skater is. `carve` runs from -1 to 1 along +X,
 * `air` from 0 to 1.
 */
export function roll(r: Skater, phase: number, carve: number, air: number) {
  const edge = Math.min(1, Math.abs(carve));
  const stride = (1 - 0.75 * edge) * (1 - air);
  const swing = sin(phase) * stride;
  r.pelvis.position.set(0.03 * swing, 0.8 - 0.05 * edge + 0.03 * air, -0.05);
  r.body.rotation.set(0.42 - 0.12 * air, 0.16 * swing, -0.1 * carve, "ZXY");
  r.head.rotation.set(-0.36, -0.12 * swing + 0.2 * carve, 0.08 * carve);
  for (const limb of r.limbs) {
    const { s, foot } = limb;
    const push = Math.max(0, s * swing);
    const inside = s * carve;
    foot.rotation.set(0.35 * push + 0.5 * air, -0.3 * s * push, 0, "YXZ");
    const ankle = vec(
      s * (0.1 + 0.13 * push),
      0.16 + 0.05 * push + (0.24 + 0.07 * s) * air,
      0.04 - 0.3 * push + 0.12 * inside - 0.16 * air,
    );
    const hip = r.pelvis.position.clone().add(vec(0.088 * s, 0, 0));
    leg(limb, hip, ankle, vec(0.12 * s, 0, 1));
    const start = joint(r, 0.181 * s, 0.4, 0);
    const drive = s * swing;
    arm(
      limb,
      start,
      vec(s * (0.5 + 0.35 * edge + 0.5 * air), -0.75 + 0.4 * air, 0.55 * drive - 0.1),
      vec(s * (0.15 + 0.4 * edge), -0.15 + 0.5 * air, 0.75 + 0.5 * drive),
    );
  }
  r.wheels.forEach((wheel) => (wheel.rotation.x = phase * 6));
}
