import { portrait } from "./portrait";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  Group,
  Vector3,
  Mesh,
  MeshPhongMaterial,
  SphereGeometry,
  LatheGeometry,
  Vector2,
  CylinderGeometry,
  CatmullRomCurve3,
  TubeGeometry,
  Object3D,
  BufferGeometry,
  Float32BufferAttribute,
} from "three";

export const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export function group(parent: Object3D, x = 0, y = 0, z = 0) {
  const g = new Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
const rubber = 0x10141a,
  leather = 0x232735,
  ivory = 0xfff1d4,
  skin = 0xc37a4e,
  metal = 0x7a7975;
type Profile = [number, number][];
export function buildSkater(art: boolean) {
  const root = new Group();
  const shirt = art ? 0xaf164b : 0x1647a5;
  const trim = art ? 0xffde91 : 0xffb522;
  const boot = art ? ivory : 0x101526;
  const materials = new Map<number, MeshPhongMaterial>();
  function mesh(
    parent: Object3D,
    geo: BufferGeometry,
    color: number,
    x = 0,
    y = 0,
    z = 0,
  ) {
    let material = materials.get(color);
    if (!material) {
      material = new MeshPhongMaterial({
        color,
        specular: color === metal ? 0xbababa : 0x242224,
        shininess: color === skin ? 16 : 36,
      });
      materials.set(color, material);
    }
    const m = new Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const sphere = new SphereGeometry(1, 20, 14);
  function oval(
    parent: Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = mesh(parent, sphere, color, x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  // Cross sections run from the bottom to the top of a limb or garment.
  function shape(parent: Object3D, color: number, points: Profile, depth = 1) {
    const geo = new LatheGeometry(
      points.map(([y, r]) => new Vector2(r, y)),
      28,
    );
    const m = mesh(parent, geo, color);
    m.scale.z = depth;
    return m;
  }
  function seam(
    parent: Object3D,
    color: number,
    r: number,
    ...points: Vector3[]
  ) {
    return mesh(
      parent,
      new TubeGeometry(new CatmullRomCurve3(points), 12, r, 7),
      color,
    );
  }
  const pelvis = group(root);
  oval(pelvis, art ? rubber : leather, 0, -0.01, 0, 0.17, 0.101, 0.11);
  const body = group(pelvis);
  body.scale.set(art ? 1.08 : 1.16, 1, 1.1);
  shape(
    body,
    shirt,
    [
      [0, 0],
      [0.004, 0.188],
      [0.016, 0.19],
      [0.023, 0.181],
      [0.065, 0.164],
      [0.1, 0.169],
      [0.108, 0.161],
      [0.16, 0.146],
      [0.23, 0.15],
      [0.31, 0.174],
      [0.375, 0.186],
      [0.417, 0.18],
      [0.45, 0.145],
      [0.478, 0.07],
      [0.48, 0],
    ],
    0.68,
  );
  shape(
    body,
    trim,
    [
      [0.46, 0.078],
      [0.49, 0.076],
      [0.494, 0.066],
    ],
    0.92,
  );
  oval(body, skin, 0, 0.495, 0, 0.063, 0.092, 0.065);
  // Flatlock seams follow the jersey and wrap around the shoulder blades.
  for (const s of [-1, 1]) {
    seam(
      body,
      trim,
      0.0025,
      vec(0.058 * s, 0.462, 0.045),
      vec(0.122 * s, 0.395, 0.086),
      vec(0.15 * s, 0.33, 0.06),
      vec(0.146 * s, 0.23, 0.032),
    );
    seam(
      body,
      trim,
      0.002,
      vec(0.055 * s, 0.465, -0.045),
      vec(0.1 * s, 0.37, -0.109),
      vec(0.14 * s, 0.22, -0.04),
    );
  }
  for (let n = 0; n < 3; n++)
    oval(
      body,
      ivory,
      -0.082 + n * 0.014,
      0.373,
      0.114,
      0.004,
      0.016,
      0.003,
    ).rotation.z = -0.35;
  // Wrap the jersey colours around both sides so they read during a turn.
  for (const side of [-1, 1]) {
    for (const [i, color] of [0xff7919, ivory, 0x00964c].entries()) {
      const y = 0.329 - i * 0.016;
      seam(
        body,
        color,
        0.009,
        vec(-0.153, y + 0.046, side * 0.064),
        vec(-0.09, y + 0.009, side * 0.103),
        vec(0, y - 0.035, side * 0.115),
        vec(0.09, y + 0.009, side * 0.103),
        vec(0.153, y + 0.046, side * 0.064),
      );
    }
  }
  const skirt = group(pelvis);
  if (art) {
    // Short flared overskirt follows the hips instead of tipping with the torso.
    shape(
      skirt,
      shirt,
      [
        [-0.142, 0.282],
        [-0.128, 0.279],
        [-0.085, 0.239],
        [-0.008, 0.201],
        [0.048, 0.18],
        [0.055, 0.15],
      ],
      0.87,
    );
    shape(
      skirt,
      trim,
      [
        [-0.14, 0.284],
        [-0.127, 0.281],
      ],
      0.87,
    );
    shape(
      pelvis,
      trim,
      [
        [0.028, 0.211],
        [0.051, 0.203],
      ],
      0.85,
    );
  }
  const wheels: Group[] = [];
  function makeSkate() {
    // Skate origin is the ankle. Straight boots put the tread at y = -0.16 m.
    const foot = group(root);
    foot.scale.set(1.33, 1, 1.18);
    oval(foot, boot, 0, -0.027, 0.04, 0.056, 0.061, 0.135);
    oval(foot, boot, 0, -0.049, 0.099, 0.056, 0.035, 0.09);
    oval(foot, art ? 0x814b2d : rubber, 0, -0.076, 0.046, 0.06, 0.015, 0.145);
    shape(
      foot,
      boot,
      [
        [-0.06, 0.054],
        [0.014, 0.057],
        [0.068, 0.067],
        [0.081, 0.063],
        [0.082, 0],
      ],
      1.18,
    );
    oval(foot, rubber, 0, 0.08, 0, 0.055, 0.008, 0.068);
    for (let i = 0; i < 6; i++) {
      const y = 0.055 - 0.012 * i,
        z = 0.077 + 0.002 * i + 0.0021 * i * i;
      seam(
        foot,
        art ? 0xc7ae90 : rubber,
        0.0035,
        vec(-0.033, y, z - 0.011),
        vec(0, y + 0.001, z),
        vec(0.033, y - 0.006, z - 0.008),
      );
    }
    const r = art ? 0.034 : 0.04;
    const axleY = r - 0.16;
    for (const z of art ? [-0.035, 0.13] : [-0.068, 0.013, 0.094, 0.175]) {
      oval(foot, metal, 0, -0.102, z, art ? 0.05 : 0.011, 0.018, 0.039);
      for (const side of art ? [-1, 1] : [0]) {
        const wheel = group(foot, side * 0.047, axleY, z);
        mesh(
          wheel,
          new CylinderGeometry(r, r, art ? 0.034 : 0.024, 24),
          art ? 0xff6627 : 0xffce42,
        ).rotation.z = Math.PI / 2;
        for (const sign of [-1, 1]) {
          const x = sign * (art ? 0.018 : 0.013);
          oval(wheel, rubber, x, 0, 0, 0.003, r * 0.65, r * 0.65);
          oval(wheel, metal, x * 1.12, 0, 0, 0.004, 0.011, 0.011);
          oval(wheel, shirt, x * 1.17, 0.016, 0, 0.003, 0.005, 0.005);
        }
        wheels.push(wheel);
      }
    }
    if (art) oval(foot, 0xb9844a, 0, -0.107, 0.181, 0.024, 0.024, 0.024);
    return foot;
  }
  const limbs = [-1, 1].map((s) => {
    const thigh = group(root),
      shin = group(root),
      foot = makeSkate();
    // Segment origins are proximal joints. Each local +Y points to the next joint.
    oval(thigh, art ? rubber : leather, 0, 0.018, 0, 0.1, 0.081, 0.107);
    if (art) {
      shape(
        thigh,
        shirt,
        [
          [0, 0.098],
          [0.098, 0.099],
          [0.135, 0.097],
        ],
        1.1,
      );
      shape(
        thigh,
        rubber,
        [
          [0, 0.093],
          [0.084, 0.096],
          [0.165, 0.092],
          [0.26, 0.077],
          [0.36, 0.056],
          [0.413, 0.051],
        ],
        1.1,
      );
    }
    if (!art) {
      shape(
        thigh,
        leather,
        [
          [0.005, 0.099],
          [0.14, 0.104],
          [0.24, 0.096],
          [0.264, 0.101],
          [0.266, 0],
        ],
        1.08,
      );
      shape(
        thigh,
        trim,
        [
          [0.247, 0.099],
          [0.254, 0.101],
        ],
        1.08,
      );
      shape(thigh, skin, [
        [0.263, 0.073],
        [0.352, 0.061],
        [0.41, 0.056],
      ]);
    }
    oval(thigh, rubber, 0, 0.412, 0, 0.055, 0.06, 0.059);
    shape(shin, rubber, [
      [0, 0.054],
      [0.06, 0.057],
      [0.125, 0.067],
      [0.17, 0.066],
      [0.22, 0.058],
      [0.3, 0.042],
      [0.38, 0.035],
      [0.41, 0.035],
    ]);
    if (!art) {
      oval(shin, leather, 0, 0.018, 0, 0.077, 0.091, 0.083);
      shape(shin, leather, [
        [0.081, 0.071],
        [0.115, 0.07],
      ]);
    }
    const upper = group(root),
      lower = group(root);
    oval(upper, shirt, 0, 0.022, 0, 0.068, 0.077, 0.068);
    shape(upper, shirt, [
      [0, 0.068],
      [0.075, 0.065],
      [0.138, 0.06],
      [0.18, 0.062],
      [0.181, 0],
    ]);
    shape(upper, trim, [
      [0.167, 0.062],
      [0.178, 0.063],
    ]);
    shape(upper, art ? shirt : skin, [
      [0.178, 0.048],
      [0.244, 0.039],
      [0.29, 0.039],
    ]);
    oval(upper, art ? shirt : rubber, 0, 0.287, 0, 0.044, 0.047, 0.044);
    shape(lower, art ? shirt : skin, [
      [0, 0.039],
      [0.057, 0.046],
      [0.099, 0.043],
      [0.206, 0.029],
      [0.25, 0.027],
    ]);
    if (!art) oval(lower, leather, 0, 0.018, 0, 0.057, 0.064, 0.054);
    shape(lower, rubber, [
      [0.201, 0.033],
      [0.253, 0.032],
    ]);
    oval(lower, art ? skin : rubber, 0, 0.287, 0, 0.035, 0.059, 0.021);
    for (let k = -1.5; k < 2; k++)
      oval(
        lower,
        skin,
        k * 0.014,
        0.351 - Math.abs(k) * 0.009,
        0,
        0.008,
        0.049,
        0.009,
      ).rotation.z = -k * 0.09;
    oval(lower, skin, s * 0.033, 0.292, 0, 0.012, 0.039, 0.014).rotation.z =
      -s * 0.51;
    // Keep the joint-to-joint lengths fixed while building out the muscle profiles.
    const bulk = art ? 1.1 : 1.17;
    for (const segment of [thigh, shin, upper, lower]) {
      segment.scale.set(bulk, 1, bulk);
    }
    oval(upper, shirt, 0, 0.047, 0, 0.076, 0.096, 0.073);
    if (!art) {
      // Rounded guards with contrasting elastic straps.
      oval(upper, leather, 0, 0.285, 0, 0.059, 0.065, 0.061);
      shape(lower, trim, [
        [0.185, 0.042],
        [0.203, 0.04],
      ]);
      shape(shin, trim, [
        [0.095, 0.072],
        [0.109, 0.072],
      ]);
      shape(shin, ivory, [
        [0.29, 0.048],
        [0.315, 0.044],
      ]);
    }
    return { s, thigh, shin, foot, upper, lower };
  });
  // Combine all fixed details per joint. Hinges and wheel axles remain independent.
  const surface = new MeshPhongMaterial({
    vertexColors: true,
    specular: 0x292829,
    shininess: 34,
  });
  root.traverse((node) => {
    if (!(node instanceof Group)) return;
    const parts = node.children.filter(
      (child): child is Mesh<BufferGeometry, MeshPhongMaterial> =>
        child instanceof Mesh,
    );
    if (parts.length < 2) return;
    const painted = parts.map((part) => {
      part.updateMatrix();
      const geo = part.geometry.clone().applyMatrix4(part.matrix);
      const rgb = new Float32Array(geo.attributes.position.count * 3);
      for (let k = 0; k < rgb.length; k += 3)
        part.material.color.toArray(rgb, k);
      geo.setAttribute("color", new Float32BufferAttribute(rgb, 3));
      return geo;
    });
    const combined = new Mesh(mergeGeometries(painted), surface);
    combined.receiveShadow = combined.castShadow = true;
    node.remove(...parts);
    node.add(combined);
  });
  // Raise just the hem over the free thigh while keeping the waist anchored.
  const fabric = skirt.children[0] as Mesh<BufferGeometry> | undefined;
  const rest = fabric?.geometry.attributes.position.clone();
  function drape(direction: Vector3, spin: number) {
    if (!fabric || !rest) return;
    const position = fabric.geometry.attributes.position;
    const spread = Math.hypot(direction.x, direction.z);
    for (let i = 0; i < rest.count; i++) {
      const x = rest.getX(i),
        y = rest.getY(i),
        z = rest.getZ(i);
      const edge = Math.max(0, (0.055 - y) / 0.197);
      const alignment =
        (x * direction.x + z * direction.z) / (Math.hypot(x, z) * spread || 1);
      const lift =
        Math.max(0, alignment) * Math.max(0, spread + direction.y * 0.5);
      const flare =
        1 + edge * (0.1 * spin + 0.018 * Math.sin(8 * Math.atan2(x, z)));
      position.setXYZ(
        i,
        x * flare,
        y + edge * (0.24 * lift + 0.034 * spin),
        z * flare,
      );
    }
    position.needsUpdate = true;
    fabric.geometry.computeVertexNormals();
  }
  const { head, tail, look } = portrait(body, art);
  return { look, root, body, pelvis, limbs, head, tail, wheels, drape };
}
export type Skater = ReturnType<typeof buildSkater>;
