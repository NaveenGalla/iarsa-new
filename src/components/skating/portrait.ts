import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhongMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const gauss = (u: number, v: number) => Math.exp(-u * u - v * v);
const { sin, cos, PI, sqrt, abs, max } = Math;

// Head coordinates are in cheek radii. Positive Z is the front of the face.
export function portrait(parent: Group, art: boolean) {
  const head = new Group();
  parent.add(head);
  head.position.set(0, 0.505, 0.012);
  const face = new Group();
  head.add(face);
  face.position.set(0, 0.233, 0.03);
  face.scale.setScalar(0.27);
  const skin = art ? 0xe8a373 : 0xda9265;
  const roots = art ? 0x24141b : 0x2e1916;
  const dark = 0x22131b;
  const sphere = new SphereGeometry(1, 24, 18);
  const mats = new Map<number, MeshPhongMaterial>();
  function add(node: Group, geo: BufferGeometry, color: number) {
    let mat = mats.get(color);
    if (!mat) {
      mat = new MeshPhongMaterial({ color, shininess: 32, specular: 0x151010 });
      mats.set(color, mat);
    }
    const part = new Mesh(geo, mat);
    node.add(part);
    return part;
  }
  function oval(node: Group, c: number, p: Point, r: Point) {
    const m = add(node, sphere, c);
    m.position.set(...p);
    m.scale.set(...r);
    return m;
  }
  function child(node: Group, x: number, y: number, z: number) {
    const g = new Group();
    node.add(g);
    g.position.set(x, y, z);
    return g;
  }
  // A soft jaw, raised cheeks, recessed orbits and nose share the same skin.
  function surface(x: number, y: number, z: number, smile: number) {
    const a = abs(x);
    const line = -0.562 + (0.84 + 0.28 * smile) * x * x + 0.018 * x;
    return (
      z +
      0.115 * gauss(x / 0.51, (y + 0.57) / 0.33) +
      0.075 * gauss((a - 0.53) / 0.26, (y + 0.29 + 0.04 * smile) / 0.19) -
      0.061 * gauss((a - 0.38) / 0.27, (y + 0.012) / 0.21) +
      0.045 * gauss((a - 0.38) / 0.32, (y - 0.235) / 0.11) +
      0.098 * gauss(x / 0.115, (y + 0.12) / 0.27) +
      0.135 * gauss(x / 0.146, (y + 0.267) / 0.102) +
      0.06 * gauss((a - 0.127) / 0.063, (y + 0.3) / 0.054) -
      0.03 * gauss((a - 0.36) / 0.056, (y - line) / 0.064) +
      0.04 * gauss(x / 0.25, (y - line + 0.053) / 0.052)
    );
  }
  const geo = new SphereGeometry(1, 160, 120);
  const pos = geo.attributes.position;
  const colors = [],
    grin = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) * 1.09 + 0.04;
    const x = pos.getX(i) * (1 - 0.165 * max(0, -y - 0.25));
    const front = pos.getZ(i);
    const z = front * 0.949 + 0.13 * max(0, -y);
    const base = new Color(skin);
    if (front > 0) {
      const cheek = gauss((abs(x) - 0.535) / 0.26, (y + 0.293) / 0.185);
      const nose = gauss(x / 0.18, (y + 0.28) / 0.132);
      const cavity = gauss((abs(x) - 0.39) / 0.311, (y - 0.046) / 0.24);
      const lips = gauss(x / 0.305, (y + 0.56 - 1.1 * x * x) / 0.059);
      const nostril = gauss((abs(x) - 0.102) / 0.036, (y + 0.315) / 0.019);
      base
        .lerp(new Color(0xf65b4b), cheek * 0.39 + nose * 0.37)
        .lerp(new Color(0x813634), cavity * 0.62 + lips * 0.52 + nostril * 0.95)
        .multiplyScalar(
          1 -
            0.37 * gauss(x / 0.93, (y - 0.71) / 0.25) -
            0.76 * max(0, -y - 0.56),
        );
    }
    colors.push(base.r, base.g, base.b);
    const jaw = y + 0.16 * max(0, (-y - 0.55) * 2) ** 2;
    pos.setXYZ(i, x, jaw, front > 0 ? surface(x, y, z, 0) : z);
    grin.push(x, jaw, front > 0 ? surface(x, y, z, 1) : z);
  }
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.morphAttributes.position = [new Float32BufferAttribute(grin, 3)];
  geo.computeVertexNormals();
  const complexion = new MeshPhongMaterial({
    vertexColors: true,
    shininess: 18,
    specular: 0x100907,
  });
  const cheeks = new Mesh(geo, complexion);
  cheeks.castShadow = true;
  face.add(cheeks);
  // Sweep tapered, ribbed locks along splines; merge all fixed hair into one draw.
  const strands = new MeshPhongMaterial({
    vertexColors: true,
    side: DoubleSide,
    specular: 0x34211b,
    shininess: 44,
  });
  const batches = new Map<Group, BufferGeometry[]>();
  function lock(
    node: Group,
    path: Point[],
    radius: number,
    color: number,
    flat = 0.73,
    fibres = true,
  ) {
    const curve = new CatmullRomCurve3(path.map((p) => V(...p)));
    const n = fibres ? 32 : 16,
      sides = fibres ? 52 : 10;
    const frames = curve.computeFrenetFrames(n, false);
    const vertices = [],
      rgb = [],
      indices = [];
    const shade = new Color(color);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        p = curve.getPointAt(t);
      const r =
        radius * (0.012 + Math.pow(sin(PI * t), 0.62) * (1.22 - 0.55 * t));
      for (let j = 0; j < sides; j++) {
        const a = (2 * PI * j) / sides;
        const rib = fibres ? sin(a * 14 + t * 3) * 0.022 : 0;
        const v = p
          .clone()
          .addScaledVector(frames.normals[i], cos(a) * r * (1 + rib))
          .addScaledVector(frames.binormals[i], sin(a) * r * flat * (1 + rib));
        vertices.push(v.x, v.y, v.z);
        const l = fibres
          ? (0.55 + 0.65 * sin(t * PI)) * (1 + rib * 6 + 0.13 * cos(a * 5))
          : 1;
        rgb.push(shade.r * l, shade.g * l, shade.b * l);
        if (i < n) {
          const k = i * sides + j,
            b = i * sides + ((j + 1) % sides);
          indices.push(k, b, k + sides, b, b + sides, k + sides);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    if (!batches.has(node)) batches.set(node, []);
    batches.get(node)!.push(g);
  }
  const smileGeo = new BufferGeometry();
  const lips = new Float32BufferAttribute(new Float32Array(33 * 2 * 3), 3);
  smileGeo.setAttribute("position", lips);
  const edges = [];
  for (let i = 0; i < 64; i += 2)
    edges.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  smileGeo.setIndex(edges);
  const smileMesh = add(face, smileGeo, 0x652529);
  smileMesh.material.side = DoubleSide;
  smileMesh.frustumCulled = false;
  function smile(amount: number) {
    cheeks.morphTargetInfluences![0] = amount;
    for (let i = 0; i <= 32; i++) {
      const u = i / 16 - 1,
        x = u * (0.337 + amount * 0.045),
        y = -0.562 + (0.84 + 0.28 * amount) * x * x + 0.018 * x;
      const thickness = 0.009 + (0.008 + 0.014 * amount) * (1 - u * u);
      for (const j of [0, 1]) {
        const yy = y + (j ? 1 : -1) * thickness;
        const z =
          0.949 * sqrt(max(0, 1 - x * x - ((yy - 0.04) / 1.09) ** 2)) -
          0.13 * yy;
        lips.setXYZ(i * 2 + j, x, yy, surface(x, yy, z, amount) + 0.009);
      }
    }
    lips.needsUpdate = true;
    smileGeo.computeVertexNormals();
  }
  const eyes = [-1, 1].map((s) => {
    oval(face, skin, [s * 0.953, -0.162, -0.01], [0.197, 0.298, 0.178]);
    oval(face, 0xb45a46, [s * 1.009, -0.158, 0.115], [0.104, 0.19, 0.047]);
    oval(face, skin, [s * 0.978, -0.22, 0.142], [0.074, 0.123, 0.041]);
    if (art)
      oval(face, 0xffbf45, [s * 1.01, -0.388, 0.104], [0.05, 0.05, 0.05]);
    const brow = child(face, s * 0.389, 0.317, 0.819);
    brow.rotation.y = s * 0.36;
    lock(
      brow,
      [
        [-0.262 * s, 0, 0.009],
        [-0.17 * s, 0.066, 0.04],
        [0.019 * s, 0.104, 0.044],
        [0.195 * s, 0.052, 0.023],
        [0.31 * s, -0.049, -0.019],
      ],
      art ? 0.042 : 0.055,
      roots,
      0.7,
      false,
    );
    const eye = child(face, 0.38 * s, -0.016, 0.818);
    eye.rotation.y = s * 0.354;
    const globe = child(eye, 0, 0, 0);
    const white = oval(globe, 0xfff7ed, [0, 0, 0], [0.27, 0.219, 0.104]);
    white.geometry = sphere.clone();
    const tones = [];
    const verts = white.geometry.attributes.position;
    for (let i = 0; i < verts.count; i++) {
      const f = verts.getY(i);
      const c = new Color(0xfff7ed).lerp(
        new Color(0x895542),
        0.45 * max(0, f) ** 2,
      );
      tones.push(c.r, c.g, c.b);
    }
    white.geometry.setAttribute("color", new Float32BufferAttribute(tones, 3));
    white.material = complexion;
    const iris = child(globe, 0, 0, 0.091);
    oval(iris, 0x301711, [0, 0, 0], [0.157, 0.165, 0.037]);
    oval(iris, 0x8d4823, [0, -0.01, 0.015], [0.141, 0.147, 0.032]);
    oval(iris, 0x281721, [0, 0.011, 0.031], [0.107, 0.12, 0.027]);
    oval(iris, 0xfffdfb, [-0.046, 0.068, 0.059], [0.041, 0.039, 0.01]);
    oval(iris, 0xffe6b9, [0.064, -0.033, 0.059], [0.016, 0.016, 0.007]);
    const lid = child(eye, 0, 0, 0.009);
    lock(
      lid,
      [
        [-0.256 * s, -0.006, 0.027],
        [-0.17 * s, 0.167, 0.042],
        [0.022 * s, 0.206, 0.042],
        [0.211 * s, 0.134, 0.039],
        [s * (art ? 0.328 : 0.275), art ? 0.101 : 0.011, 0.02],
      ],
      art ? 0.021 : 0.017,
      dark,
      0.85,
      false,
    );
    if (art)
      lock(
        lid,
        [
          [0.197 * s, 0.118, 0.047],
          [s * 0.267, 0.157, 0.039],
          [0.309 * s, 0.171, 0.034],
        ],
        0.013,
        dark,
        0.8,
        false,
      );
    if (!art) {
      const rim = child(face, s * 0.402, -0.014, 0.949);
      rim.rotation.y = s * 0.253;
      add(rim, new TorusGeometry(0.353, 0.031, 12, 64), 0x201921);
      lock(
        face,
        [
          [s * 0.725, 0.055, 0.865],
          [s * 0.87, 0.078, 0.618],
          [s * 0.973, 0.057, 0.324],
          [s * 0.996, 0.01, -0.119],
        ],
        0.035,
        dark,
        1,
        false,
      );
    }
    for (let k = 0; k < 4; k++) {
      const x = s * (0.461 + 0.046 * k),
        y = -0.29 + 0.025 * sin(k * 4);
      const z = 0.949 * sqrt(1 - x * x - ((y - 0.04) / 1.09) ** 2) - 0.13 * y;
      oval(face, 0xb16045, [x, y, surface(x, y, z, 0)], [0.012, 0.012, 0.012]);
    }
    return { s, brow, globe, iris, lid };
  });
  if (!art)
    lock(
      face,
      [
        [-0.105, 0.053, 1.023],
        [0, 0.089, 1.051],
        [0.105, 0.053, 1.023],
      ],
      0.029,
      dark,
      1,
      false,
    );
  const tail = child(face, 0.474, 0.829, -0.64);
  oval(face, roots, [0, 0.326, -0.35], [1.058, 1.014, 0.895]);
  oval(face, roots, [0, 0.875, -0.024], [0.952, 0.508, 0.814]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = 0.42 - i * 0.148;
      lock(
        face,
        [
          [s * 0.56, 1, z],
          [s * 0.866, 0.761, z + 0.072],
          [s * 0.998, 0.38, z],
          [s * 0.926, 0.064 - i * 0.025, z - 0.159],
          [s * 0.883, -0.192, z - 0.185],
        ],
        0.138,
        i % 2 ? 0x442318 : roots,
      );
    }
  }
  if (art) {
    for (let j = 0; j < 5; j++) {
      const u = j * 0.062;
      lock(
        face,
        [
          [0.428, 1.1, 0.37],
          [0.146, 1.023 + u, 0.71],
          [-0.27, 0.811 + u, 0.868 - u * 0.36],
          [-0.84, 0.559 + u, 0.585],
          [-0.99, 0.309, 0.164],
        ],
        0.119,
        j % 2 ? 0x56291d : 0x3a1a19,
      );
    }
    lock(
      face,
      [
        [0.364, 0.977, 0.635],
        [0.568, 0.786, 0.883],
        [0.826, 0.628, 0.668],
        [0.949, 0.31, 0.573],
      ],
      0.12,
      0x49221a,
    );
    lock(
      face,
      [
        [0.234, 0.93, 0.639],
        [0.018, 0.634, 0.88],
        [-0.359, 0.612, 0.939],
        [-0.875, 0.51, 0.478],
      ],
      0.059,
      0x431f1a,
    );
    oval(tail, 0xb70c40, [0, 0.068, -0.19], [0.388, 0.32, 0.29]);
    for (let i = -4; i <= 4; i++) {
      const u = i / 4;
      lock(
        tail,
        [
          [0, 0, -0.21],
          [0.222 * u, 0.315, -0.528],
          [0.319 * u, 0.135, -0.99],
          [0.276 * u, -0.443 + 0.09 * sin(i * 2), -1.304],
          [0.276 * u, -0.64 + u * 0.21, -1.67],
          [
            0.322 * u,
            -0.51 + u * 0.24 + 0.127 * sin(i * 1.9),
            -1.97 + 0.19 * cos(i * 2.11),
          ],
        ],
        0.218,
        i % 2 ? 0x50261c : roots,
      );
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const k = i * 0.093;
        lock(
          face,
          [
            [0.192, 1.068, 0.53],
            [0.18 + s * 0.32, 0.744 + k, 0.795 - k * 0.54],
            [0.805 * s, 0.568 + k, 0.525 - k * 0.32],
            [1.04 * s, 0.432 + k * 0.54, 0.084],
            [s * 0.822, 0.177, -0.56],
          ],
          0.144,
          i % 2 ? 0x48231c : 0x371b1a,
        );
      }
      lock(
        face,
        [
          [s * 0.702, 0.687, 0.659],
          [s * 0.917, 0.466, 0.473],
          [s * 0.871, 0.029, 0.533],
          [s * 0.904, -0.297, 0.451],
        ],
        0.069,
        0x482420,
      );
    }
    lock(
      face,
      [
        [-1.042, 0.35, 0.022],
        [-0.86, 1.025, 0.16],
        [0, 1.371, 0.234],
        [0.86, 1.025, 0.16],
        [1.042, 0.35, 0.022],
      ],
      0.091,
      0xd12054,
      0.91,
      false,
    );
    oval(face, 0xba1749, [0, 0.289, 0.926], [0.032, 0.039, 0.022]);
  } else {
    // Layers change direction across the part, from short temple locks
    // to the longer waves that curve back over the crown.
    for (let i = 0; i < 7; i++) {
      const k = i * 0.089;
      lock(
        face,
        [
          [0.505, 0.575, 0.615],
          [0.182, 0.809 + k * 0.68, 0.914 - k * 0.48],
          [-0.287, 0.762 + k, 0.937 - k * 0.45],
          [-0.799, 0.634 + k + 0.06 * sin(i * 3), 0.669 - k * 0.44],
          [
            -1.109 + 0.073 * i,
            0.634 + k + 0.17 * sin(i * 2.37),
            0.558 - k * 0.32,
          ],
        ],
        0.159,
        i % 2 ? 0x582d1c : 0x3a201a,
      );
    }
    lock(
      face,
      [
        [0.428, 0.714, 0.652],
        [0.072, 0.841, 0.993],
        [-0.348, 0.727, 1.018],
        [-0.841, 0.821, 0.807],
        [-1.026, 1.024, 0.521],
      ],
      0.148,
      0x62321f,
    );
    lock(
      face,
      [
        [0.39, 0.601, 0.728],
        [0.122, 0.684, 1.021],
        [-0.264, 0.593, 0.982],
        [-0.686, 0.592, 0.846],
        [-0.989, 0.438, 0.597],
      ],
      0.084,
      0x44201a,
    );
    lock(
      face,
      [
        [0.232, 0.989, 0.801],
        [-0.264, 1.21, 0.81],
        [-0.669, 1.21, 0.528],
        [-0.784, 1.46, 0.331],
      ],
      0.141,
      0x4a241d,
    );
    lock(
      face,
      [
        [0.245, 0.804, 0.612],
        [0.242, 1.296, 0.578],
        [0.067, 1.468, 0.46],
        [0.137, 1.68, 0.232],
      ],
      0.159,
      0x47201b,
    );
    lock(
      face,
      [
        [0.27, 0.652, 0.77],
        [0.604, 0.987, 0.802],
        [0.827, 0.797, 0.628],
        [0.958, 0.625, 0.548],
        [1.136, 0.54, 0.404],
      ],
      0.15,
      0x522c1d,
    );
    for (let i = 0; i < 5; i++) {
      const k = i * 0.106;
      lock(
        face,
        [
          [0.382, 0.696, 0.56],
          [0.623, 0.904 + k, 0.595 - k],
          [0.971, 0.718 + k, 0.343 - k],
          [1.15 - 0.091 * i, 0.405 + k, 0.201 - k],
        ],
        0.157,
        i % 2 ? 0x50291c : roots,
      );
    }
    lock(
      face,
      [
        [0.208, 1, 0.588],
        [-0.154, 1.297, 0.568],
        [-0.316, 1.481, 0.354],
        [-0.232, 1.656, 0.216],
      ],
      0.153,
      0x532b1c,
    );
  }
  for (const [node, parts] of batches) {
    const combined = mergeGeometries(parts);
    node.add(new Mesh(combined, strands));
    parts.forEach((g) => g.dispose());
  }
  function look(x: number, y: number, blink: number, expression: number) {
    smile(expression);
    for (const { s, brow, globe, iris, lid } of eyes) {
      brow.position.y = 0.312 + 0.046 * expression + 0.035 * x * s - 0.039 * y;
      brow.rotation.z = -s * (0.035 + 0.075 * expression);
      iris.position.x = 0.061 * x - s * 0.019;
      iris.position.y = -0.042 * y + 0.012;
      const open = 1 - blink;
      globe.scale.y = 0.022 + open * (0.979 - 0.09 * expression);
      lid.scale.y = 0.04 + open * (0.96 - 0.12 * expression);
      lid.position.y = -0.045 * blink;
      lid.position.z = 0.009 + 0.11 * blink;
    }
  }
  return { head, tail, look };
}
