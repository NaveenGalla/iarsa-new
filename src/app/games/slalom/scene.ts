import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildSkater } from "@/components/skating/model";
import { roll } from "@/components/skating/movement";
import { shadowMap } from "@/components/skating/rink";
import {
  BOOST_LENGTH,
  coneX,
  RAMP_HEIGHT,
  RAMP_LENGTH,
  rivalAt,
  TRACK_HALF,
  trafficAt,
  type GameEvent,
  type Run,
} from "./engine";
import { ENDLESS_ROOM } from "./endless";
import { makeFinishGantry } from "./props";

// Looking along +Z puts world +X on screen left, so rules x is drawn at -x.
const VIEW = 75;
const PAD_IDLE = new THREE.Color(0xfff3c4);
const PAD_CALL = new THREE.Color(0xff8a3d);
const PAD_HIT = new THREE.Color(0x36e08a);
const PAD_MISS = new THREE.Color(0x7c8b87);

const MORNING = {
  sky: ["#5fb4e5", "#bfe3ee", "#ffe2bd"],
  fog: 0xfbe3c6,
  fill: [0xe8f6ff, 0xc9a27c, 2.1],
  sun: [0xffe0ad, 2.6],
  court: ["#3d9c93", "#2f867e"],
  ground: 0xa9c47c,
  wall: [0xfff4e0, 0x1f8f84, 0xf0b63c],
  skyline: 0xffffff,
};
const SUNSET: typeof MORNING = {
  sky: ["#5b4b9a", "#f08a72", "#ffd08a"],
  fog: 0xffc58e,
  fill: [0xffd9c9, 0xa8708a, 2],
  sun: [0xffb27a, 2.7],
  court: ["#a9536b", "#96465f"],
  ground: 0xe2b27e,
  wall: [0xfff0dc, 0x5b4b9a, 0xffc15a],
  skyline: 0x9a6a92,
};
const NIGHT: typeof MORNING = {
  sky: ["#070d2b", "#16245a", "#3b4a8c"],
  fog: 0x2a3670,
  fill: [0xb9c8ff, 0x2b3a5c, 1.7],
  sun: [0xe6ecff, 2],
  court: ["#2c5fa3", "#244f8c"],
  ground: 0x1f4a3f,
  wall: [0xdfe8ff, 0xffc21f, 0x5b7be0],
  skyline: 0xffffff,
};
/** An indoor hall for the Nationals. */
const ARENA: typeof MORNING = {
  sky: ["#150d2b", "#1d1238", "#2a1b4d"],
  fog: 0x2a1b4d,
  fill: [0xf1eaff, 0x4a3970, 2],
  sun: [0xfff3dd, 2.3],
  court: ["#6a4bb5", "#5b3fa1"],
  ground: 0x2b2147,
  wall: [0x1a1433, 0xffc21f, 0xff8a3d],
  skyline: 0xffffff,
};
const SHIRTS = [0xe2603a, 0x2f9e6b, 0x8b5bd6, 0xd9a21b];
const RIVAL_SHIRTS: Record<string, number> = { Comet: 0xff4f9a, Blaze: 0xff8a1f, Nova: 0x9be04a };

function paint(geometry: THREE.BufferGeometry, color: number) {
  const c = new THREE.Color(color);
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function coneGeometry() {
  return mergeGeometries([
    paint(new THREE.BoxGeometry(0.58, 0.06, 0.58).translate(0, 0.03, 0), 0xe04a12),
    paint(new THREE.CylinderGeometry(0.05, 0.24, 0.78, 14).translate(0, 0.44, 0), 0xff6a24),
    paint(new THREE.CylinderGeometry(0.125, 0.18, 0.2, 14).translate(0, 0.46, 0), 0xffffff),
  ]);
}

function starGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? 0.15 : 0.34;
    const angle = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const [px, py] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
    if (i) shape.lineTo(px, py);
    else shape.moveTo(px, py);
  }
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 1,
  }).translate(0, 0, -0.04);
}

function palmGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    parts.push(
      paint(
        new THREE.CylinderGeometry(0.13 - i * 0.008, 0.17 - i * 0.008, 0.95, 7)
          .rotateZ(-0.05 * i)
          .translate(0.03 * i * i, 0.45 + i * 0.9, 0),
        i % 2 ? 0x8a6a48 : 0x7b5c3d,
      ),
    );
  }
  for (let f = 0; f < 11; f++) {
    const blade = new THREE.PlaneGeometry(0.62, 2.7, 2, 6).translate(0, 1.35, 0);
    const pos = blade.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const along = pos.getY(i) / 2.7;
      const across = pos.getX(i) * Math.sin(Math.PI * Math.min(1, along * 0.86 + 0.12));
      pos.setXYZ(
        i,
        across,
        0.75 * Math.sin(along * 2.1) - 1.35 * along * along - Math.abs(across) * 0.5,
        along * 2.35,
      );
    }
    blade.computeVertexNormals();
    blade.rotateY((f / 11) * Math.PI * 2 + (f % 2) * 0.2).translate(0.75, 5.3, 0);
    parts.push(paint(blade, f % 2 ? 0x3f9a58 : 0x2f8450));
  }
  return mergeGeometries(parts);
}

function treeGeometry() {
  return mergeGeometries([
    paint(new THREE.CylinderGeometry(0.14, 0.2, 1.8, 7).translate(0, 0.9, 0), 0x7b5c3d),
    paint(new THREE.SphereGeometry(1.35, 10, 8).translate(0, 2.7, 0), 0x5aa55b),
    paint(new THREE.SphereGeometry(0.95, 10, 8).translate(0.8, 2.3, 0.3), 0x4b9450),
    paint(new THREE.SphereGeometry(0.9, 10, 8).translate(-0.8, 2.4, -0.2), 0x6bb364),
  ]);
}

function wallGeometry([side, stripe, post]: number[]) {
  return mergeGeometries([
    paint(new THREE.BoxGeometry(0.25, 0.8, 9.6).translate(0, 0.4, 0), side),
    paint(new THREE.BoxGeometry(0.29, 0.16, 9.6).translate(0, 0.5, 0), stripe),
    paint(new THREE.BoxGeometry(0.42, 1.1, 0.42).translate(0, 0.55, 4.8), post),
  ]);
}

function lampGeometry() {
  return mergeGeometries([
    paint(new THREE.CylinderGeometry(0.06, 0.1, 4.2, 8).translate(0, 2.1, 0), 0x4a3a5e),
    paint(new THREE.CylinderGeometry(0.2, 0.26, 0.3, 8).translate(0, 0.15, 0), 0x4a3a5e),
    paint(new THREE.SphereGeometry(0.34, 12, 10).translate(0, 4.4, 0), 0xfff1c2),
    paint(new THREE.ConeGeometry(0.36, 0.22, 10).translate(0, 4.8, 0), 0x4a3a5e),
  ]);
}

/** Striped bar, one unit wide so each hurdle can stretch it. */
function barGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    parts.push(
      paint(
        new THREE.BoxGeometry(1 / 9, 0.15, 0.12).translate((i - 4) / 9, 0.41, 0),
        i % 2 ? 0xffffff : 0xe8313f,
      ),
    );
  }
  return mergeGeometries(parts);
}

function postGeometry() {
  return mergeGeometries([
    paint(new THREE.BoxGeometry(0.12, 0.62, 0.12).translate(0, 0.31, 0), 0x2b2350),
    paint(new THREE.BoxGeometry(0.16, 0.05, 0.6).translate(0, 0.025, 0), 0x2b2350),
  ]);
}

function rampGeometry() {
  const wedge = new THREE.BoxGeometry(1, RAMP_HEIGHT, RAMP_LENGTH).translate(
    0,
    RAMP_HEIGHT / 2,
    RAMP_LENGTH / 2,
  );
  const pos = wedge.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0.1 && pos.getZ(i) < 0.1) pos.setY(i, 0.01);
  }
  wedge.computeVertexNormals();
  const parts = [paint(wedge, 0x2f6fc4)];
  const slope = Math.atan(RAMP_HEIGHT / RAMP_LENGTH);
  for (const at of [0.25, 0.55, 0.85]) {
    for (const side of [-1, 1]) {
      parts.push(
        paint(
          new THREE.PlaneGeometry(0.42, 0.24)
            .rotateX(-Math.PI / 2)
            .rotateY(side * 0.42)
            .translate(side * 0.18, 0.025, 0)
            .rotateX(-slope)
            .translate(0, RAMP_HEIGHT * at, RAMP_LENGTH * at),
          0xffe27a,
        ),
      );
    }
  }
  return mergeGeometries(parts);
}

/** A hoop with a clock face on top. */
function clockGeometry() {
  const parts = [
    paint(new THREE.TorusGeometry(0.95, 0.09, 8, 28).translate(0, 1.05, 0), 0x23d3c3),
    paint(
      new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24).rotateX(Math.PI / 2).translate(0, 2.25, 0),
      0x23d3c3,
    ),
    paint(
      new THREE.CylinderGeometry(0.33, 0.33, 0.18, 24).rotateX(Math.PI / 2).translate(0, 2.25, 0),
      0xffffff,
    ),
    paint(new THREE.BoxGeometry(0.06, 0.24, 0.24).translate(0, 2.35, 0), 0x2b2350),
    paint(new THREE.BoxGeometry(0.18, 0.06, 0.24).translate(-0.07, 2.25, 0), 0x2b2350),
  ];
  return mergeGeometries(parts);
}

function buntingGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const colors = [0xf0503c, 0xffc52e, 0x1f8f84, 0xffffff, 0x2f6fc4];
  for (const side of [-1, 1]) {
    parts.push(
      paint(new THREE.CylinderGeometry(0.05, 0.07, 7.6, 6).translate(side * 4.3, 3.8, 0), 0xe9e2d2),
    );
  }
  for (let i = 0; i < 17; i++) {
    const t = i / 16;
    const flag = new THREE.BufferGeometry();
    const fx = -4.1 + 8.2 * t;
    const fy = 7.5 - 1.1 * Math.sin(Math.PI * t);
    flag.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [fx - 0.19, fy, 0, fx + 0.19, fy, 0, fx, fy - 0.42, 0],
        3,
      ),
    );
    flag.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
    flag.setIndex([0, 1, 2]);
    flag.computeVertexNormals();
    parts.push(paint(flag, colors[i % colors.length]));
  }
  return mergeGeometries(parts);
}

/** Dark blocks with a scatter of lit windows. */
function nightSkylineGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const random = (seed: number) => {
    const n = Math.sin(seed * 12.9898) * 43758.5453;
    return n - Math.floor(n);
  };
  for (let i = 0; i < 26; i++) {
    const n = random(i);
    const width = 5 + n * 4;
    const height = 6 + n * 13;
    const cx = (i - 12.5) * 7.4;
    parts.push(
      paint(new THREE.BoxGeometry(width, height, 3).translate(cx, height / 2 - 1, 0), i % 3 ? 0x141d4a : 0x1b2659),
    );
    for (let w = 0; w < 9; w++) {
      const wx = cx + (Math.floor(random(i * 31 + w) * 4) - 1.5) * (width / 5);
      const wy = 1.5 + Math.floor(random(i * 17 + w * 3) * (height / 1.8)) * 1.6;
      if (wy > height - 2) continue;
      parts.push(paint(new THREE.BoxGeometry(0.6, 0.7, 0.1).translate(wx, wy, -1.6), 0xffd98a));
    }
  }
  return mergeGeometries(parts);
}

function floodlightGeometry() {
  return paint(new THREE.CylinderGeometry(0.09, 0.15, 7.2, 8).translate(0, 3.6, 0), 0x5a6b9c);
}
const lampHeadGeometry = () => new THREE.BoxGeometry(1.3, 0.55, 0.3).translate(0, 7.3, 0);

const STAND = 12;
const standRow = (row: number) => ({ x: 7.2 + row * 1.25, y: 0.7 + row * 0.75 });

/** One block of stepped seating, for the skater's left. */
function standGeometry() {
  return mergeGeometries(
    Array.from({ length: 6 }, (_, row) => {
      const { x, y } = standRow(row);
      return paint(new THREE.BoxGeometry(1.25, y, STAND).translate(x, y / 2, 0), row % 2 ? 0x3a2c66 : 0x443478);
    }),
  );
}

function crowdGeometry() {
  const shirts = [0xff8a3d, 0xffffff, 0x2fae66, 0xffc21f, 0x4aa8ff, 0xf0567a];
  const skins = [0x8a5a3c, 0xa9714b, 0x6f4630];
  const parts: THREE.BufferGeometry[] = [];
  for (let row = 0; row < 6; row++) {
    const { x, y } = standRow(row);
    for (let seat = 0; seat < 12; seat++) {
      const n = row * 7 + seat * 5;
      if (n % 9 === 0) continue;
      const z = (seat + 0.5 + (row % 2) * 0.4 - 6) * (STAND / 12.5);
      parts.push(
        paint(new THREE.BoxGeometry(0.36, 0.55, 0.5).translate(x, y + 0.28, z), shirts[n % 6]),
        paint(new THREE.SphereGeometry(0.2, 6, 4).translate(x, y + 0.75, z), skins[n % 3]),
      );
    }
  }
  return mergeGeometries(parts);
}

/** Roof truss with a saffron, white and green banner on each side. */
function trussGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  // Over the stands only, so nothing hides the big screen.
  for (const side of [-1, 1]) {
    parts.push(paint(new THREE.BoxGeometry(10, 0.35, 0.35).translate(side * 12, 10.4, 0), 0x54448a));
    [0xff9933, 0xffffff, 0x138808].forEach((color, i) => {
      parts.push(
        paint(new THREE.BoxGeometry(2.7, 0.6, 0.06).translate(side * 9, 9.9 - i * 0.6, 0), color),
      );
    });
  }
  return mergeGeometries(parts);
}
const roofLampGeometry = () =>
  mergeGeometries([-15, -12, 12, 15].map((x) => new THREE.BoxGeometry(2.4, 0.16, 0.5).translate(x, 10.1, 0)));

/** One unit wide, so each strip can stretch it. */
function boostGeometry() {
  const parts = [paint(new THREE.PlaneGeometry(1, BOOST_LENGTH).rotateX(-Math.PI / 2), 0x0fb5d8)];
  for (let i = 0; i < 3; i++) {
    const z = -0.95 + i * 0.95;
    const arrow = new THREE.BufferGeometry();
    // A chevron pointing the way the skater is going.
    const tip = [0, 0.008, z + 0.4];
    const notch = [0, 0.008, z + 0.05];
    const corner = (side: number, back: number) => [side * 0.36, 0.008, z - back];
    arrow.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [-1, 1].flatMap((side) => {
          const [a, b] = [corner(side, 0), corner(side, 0.35)];
          return [tip, a, b, tip, b, notch].flat();
        }),
        3,
      ),
    );
    arrow.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(24).fill(0), 2));
    arrow.setIndex(Array.from({ length: 12 }, (_, k) => k));
    arrow.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(Array.from({ length: 12 }, () => [0, 1, 0]).flat(), 3),
    );
    parts.push(paint(arrow, 0xffffff));
  }
  return mergeGeometries(parts);
}

function skylineGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const n = seed - Math.floor(seed);
    const height = 5 + n * 12;
    parts.push(
      paint(
        new THREE.BoxGeometry(5 + n * 4, height, 3).translate((i - 12.5) * 7.4, height / 2 - 1, 0),
        i % 3 ? 0xd9d6d0 : 0xe8cdb4,
      ),
    );
  }
  return mergeGeometries(parts);
}

function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createScene(container: HTMLElement, reducedMotion: boolean, world: number) {
  const seaside = world === 2;
  const night = world === 3;
  const arena = world === 4;
  const look = arena ? ARENA : night ? NIGHT : seaside ? SUNSET : MORNING;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.domElement.className = "slalom3dCanvas";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const skyTexture = canvasTexture(4, 256, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, look.sky[0]);
    gradient.addColorStop(0.24, look.sky[1]);
    gradient.addColorStop(0.42, look.sky[2]);
    gradient.addColorStop(1, look.sky[2]);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 4, 256);
  });
  scene.background = skyTexture;
  scene.fog = new THREE.Fog(look.fog, 34, VIEW + 8);
  const camera = new THREE.PerspectiveCamera(56, 1, 0.2, 260);

  const fill = new THREE.HemisphereLight(...(look.fill as [number, number, number]));
  scene.add(fill);
  const sun = new THREE.DirectionalLight(look.sun[0], look.sun[1]);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 17, bottom: -9, near: 1, far: 50 });
  scene.add(sun, sun.target);

  const courtTexture = canvasTexture(256, 256, (c) => {
    c.fillStyle = look.court[0];
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#ffffff0d";
    for (let i = 0; i < 260; i++) c.fillRect((i * 73) % 256, (i * 151) % 256, 2, 2);
    c.fillStyle = look.court[1];
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = "#ffffffd9";
    c.fillRect(5, 0, 7, 256);
    c.fillRect(244, 0, 7, 256);
  });
  courtTexture.wrapT = THREE.RepeatWrapping;
  courtTexture.anisotropy = 8;
  const FLOOR = 120;
  const TILE = 12;
  courtTexture.repeat.set(1, FLOOR / TILE);
  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(TRACK_HALF * 2 + 0.5, FLOOR),
    new THREE.MeshPhongMaterial({ map: courtTexture, shininess: 22, specular: 0x33443f }),
  );
  court.rotation.x = -Math.PI / 2;
  court.receiveShadow = true;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 260),
    new THREE.MeshLambertMaterial({ color: look.ground }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.03;
  ground.receiveShadow = true;
  scene.add(court, ground);

  // The sea runs along the skater's right, with the sun going down over it.
  const sea = new THREE.Group();
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(8, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff0b8, fog: false }),
  );
  sunDisc.rotation.y = Math.PI;
  if (seaside) {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 260).rotateX(-Math.PI / 2).translate(-70, -0.01, 90),
      new THREE.MeshBasicMaterial({ color: 0x8a6fa8 }),
    );
    const foam = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 260).rotateX(-Math.PI / 2).translate(-10, 0, 90),
      new THREE.MeshBasicMaterial({ color: 0xffe9d6 }),
    );
    sea.add(water, foam, sunDisc);
    scene.add(sea);
  }

  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6cf, fog: false });
  if (night) {
    const spots: number[] = [];
    for (let i = 0; i < 90; i++) {
      spots.push(((i * 61) % 240) - 120, 26 + ((i * 37) % 60), 0);
    }
    const stars = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(spots, 3)),
      new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false }),
    );
    stars.position.z = 125;
    stars.frustumCulled = false;
    const moon = new THREE.Mesh(new THREE.CircleGeometry(4, 32), lampMat);
    moon.rotation.y = Math.PI;
    moon.position.set(-30, 27, 124);
    sea.add(stars, moon);
    scene.add(sea);
  }

  const painted = new THREE.MeshPhongMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    shininess: 14,
  });
  const matrix = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const position = new THREE.Vector3();
  const scaling = new THREE.Vector3();
  /**
   * Set item i from `matrix`. An endless course has more items than its mesh, so
   * new ones take the slots of those left far behind.
   */
  const put = (mesh: THREE.InstancedMesh, i: number) => {
    mesh.setMatrixAt(i % mesh.count, matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };
  const color = (mesh: THREE.InstancedMesh, i: number, value: THREE.Color) => {
    mesh.setColorAt(i % mesh.count, value);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  const place = (
    mesh: THREE.InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    size = 1,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    quat.setFromEuler(euler.set(rx, ry, rz));
    matrix.compose(position.set(x, y, z), quat, scaling.setScalar(size));
    put(mesh, i);
  };

  type Scenery = {
    geo: THREE.BufferGeometry;
    mat?: THREE.Material;
    count: number;
    step: number;
    x: (i: number) => number;
    size: number;
    paired?: boolean;
    turn?: (i: number) => number;
    cheer?: boolean;
  };
  const wall = {
    geo: wallGeometry(look.wall),
    count: 22,
    step: 9.6,
    x: (i: number) => (i % 2 ? 4.9 : -4.9),
    size: 1,
    paired: true,
  };
  // Built on demand, so each world only makes its own scenery.
  const hall = (): Scenery[] => [
    ...[standGeometry(), crowdGeometry()].map((geo, i) => ({
      geo,
      count: 18,
      step: STAND,
      x: () => 0,
      size: 1,
      paired: true,
      // The left block turned round makes the right one.
      turn: (k: number) => (k % 2 ? Math.PI : 0),
      cheer: i === 1,
    })),
    { geo: trussGeometry(), count: 5, step: 21, x: () => 0, size: 1 },
    { geo: roofLampGeometry(), mat: lampMat, count: 5, step: 21, x: () => 0, size: 1 },
    wall,
  ];
  const park = (): Scenery[] => [
    { geo: palmGeometry(), count: 18, step: 11, x: (i: number) => (i % 2 ? 6.4 : -6.4), size: 1 },
    ...(night
      ? [floodlightGeometry(), lampHeadGeometry()].map((geo, i) => ({
          geo,
          mat: i ? lampMat : undefined,
          count: 12,
          step: 26,
          x: (k: number) => (k % 2 ? 5.8 : -5.8),
          size: 1,
          paired: true,
        }))
      : []),
    seaside
      ? { geo: lampGeometry(), count: 10, step: 18, x: (i: number) => (i % 2 ? 5.7 : -5.7), size: 1 }
      : { geo: treeGeometry(), count: 16, step: 13, x: (i: number) => (i % 2 ? 10.5 : -11.5), size: 1.3 },
    wall,
    { geo: buntingGeometry(), count: 4, step: 27, x: () => 0, size: 1 },
  ];
  // Scenery repeats: items the skater has passed are moved up ahead.
  const scenery = (arena ? hall() : park()).map((item) => {
    const mesh = new THREE.InstancedMesh(item.geo, item.mat ?? painted, item.count);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { ...item, mesh };
  });
  const skyline = new THREE.Mesh(
    night ? nightSkylineGeometry() : skylineGeometry(),
    new THREE.MeshBasicMaterial({
      color: look.skyline,
      vertexColors: true,
      fog: false,
      transparent: true,
      opacity: night ? 1 : 0.5,
    }),
  );
  skyline.visible = !arena;
  scene.add(skyline);
  // The far end of the hall: a full stand around a big screen.
  const endTexture = canvasTexture(arena ? 1024 : 1, arena ? 512 : 1, (c) => {
    if (!arena) return;
    c.fillStyle = "#2a1b4d";
    c.fillRect(0, 0, 1024, 512);
    const colors = ["#ff8a3d", "#ffffff", "#2fae66", "#ffc21f", "#4aa8ff", "#f0567a"];
    for (let row = 0; row < 16; row++) {
      c.fillStyle = row % 2 ? "#3a2c66" : "#443478";
      c.fillRect(0, 300 + row * 13, 1024, 13);
      for (let seat = 0; seat < 128; seat++) {
        const n = row * 7 + seat * 5;
        if (n % 9 === 0) continue;
        c.fillStyle = colors[(n + row) % 6];
        c.globalAlpha = 0.75;
        c.fillRect(seat * 8 + (row % 2) * 4, 303 + row * 13, 5, 8);
        c.globalAlpha = 1;
      }
    }
    c.fillStyle = "#0f0a20";
    c.fillRect(372, 196, 280, 104);
    c.strokeStyle = "#ffc21f";
    c.lineWidth = 4;
    c.strokeRect(372, 196, 280, 104);
    c.textAlign = "center";
    c.fillStyle = "#ffffff";
    c.font = "900 46px sans-serif";
    c.fillText("NATIONALS", 512, 248, 196);
    c.fillStyle = "#ffc21f";
    c.font = "800 30px sans-serif";
    c.fillText("FINALS", 512, 284);
  });
  const hallEnd = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 70),
    new THREE.MeshBasicMaterial({ map: endTexture, fog: false }),
  );
  hallEnd.rotation.y = Math.PI;
  hallEnd.visible = arena;
  scene.add(hallEnd);

  const skater = buildSkater(false);
  skater.root.scale.setScalar(1.12);
  scene.add(skater.root);
  const contactTexture = shadowMap();
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1.2),
    new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  scene.add(contact);

  // Other skaters are built once and reused as the player catches up with them.
  type Other = {
    rig: ReturnType<typeof buildSkater>;
    shade: THREE.Mesh;
    /** Materials that fade when a rival overlaps the player. */
    fade: Set<THREE.Material>;
  };
  const others: Other[] = [];
  const rivals: Other[] = [];
  const makeOther = (art: boolean, shirt: number): Other => {
    const rig = buildSkater(art);
    const own = new THREE.Color(art ? 0xaf164b : 0x1647a5);
    const next = new THREE.Color(shirt);
    rig.root.scale.setScalar(1.12);
    rig.root.traverse((node) => {
      node.castShadow = false;
      if (!(node instanceof THREE.Mesh)) return;
      // Most parts are merged with their colours baked in; a few keep a material.
      const baked = node.geometry.attributes.color;
      if (!baked) {
        if (node.material.color?.equals(own)) node.material.color.copy(next);
        return;
      }
      for (let i = 0; i < baked.count; i++) {
        if (Math.abs(baked.getX(i) - own.r) + Math.abs(baked.getZ(i) - own.b) < 0.001) {
          baked.setXYZ(i, next.r, next.g, next.b);
        }
      }
    });
    const shade = new THREE.Mesh(contact.geometry, contact.material);
    shade.rotation.x = -Math.PI / 2;
    scene.add(rig.root, shade);
    return { rig, shade, fade: new Set() };
  };
  const show = (other: Other, x: number, y: number, z: number, visible: boolean) => {
    other.rig.root.visible = other.shade.visible = visible;
    other.rig.root.position.set(x, y, z);
    other.shade.position.set(x, 0.02, z);
  };

  const sparks = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.07, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    48,
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  const sparkState = Array.from({ length: 48 }, () => ({
    life: 0,
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
  }));
  let sparkNext = 0;
  const sparkColor = new THREE.Color();
  const burst = (x: number, y: number, z: number, count: number, color: number) => {
    for (let n = 0; n < count; n++) {
      const i = sparkNext++ % sparkState.length;
      const angle = (n / count) * Math.PI * 2;
      sparkState[i].life = 0.55;
      sparkState[i].p.set(x, y, z);
      sparkState[i].v.set(Math.cos(angle) * 2.6, 2 + Math.sin(angle) * 2.2, 5 + (n % 3));
      sparks.setColorAt(i, sparkColor.setHex(color));
    }
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
  };

  const coneGeo = coneGeometry();
  const starGeo = starGeometry();
  const barGeo = barGeometry();
  const postGeo = postGeometry();
  const rampGeo = rampGeometry();
  const clockGeo = clockGeometry();
  const boostGeo = boostGeometry();
  const boostMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const railGeo = new THREE.PlaneGeometry(1, 0.14).rotateX(-Math.PI / 2);
  const railMat = new THREE.MeshBasicMaterial({ color: 0x0c1738, transparent: true, opacity: 0.75 });
  const poolGeo = new THREE.PlaneGeometry(11, 17).rotateX(-Math.PI / 2);
  const poolTexture = canvasTexture(128, 128, (c) => {
    const glow = c.createRadialGradient(64, 64, 4, 64, 64, 63);
    glow.addColorStop(0, "#fff3c4");
    glow.addColorStop(0.55, "#a08f60");
    glow.addColorStop(1, "#000000");
    c.fillStyle = glow;
    c.fillRect(0, 0, 128, 128);
  });
  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTexture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.6,
  });
  const padGeo = new THREE.PlaneGeometry(1, 1.3).rotateX(-Math.PI / 2);
  const starMat = new THREE.MeshPhongMaterial({
    color: 0xffc21f,
    emissive: 0xb56a00,
    emissiveIntensity: 0.55,
    shininess: 90,
  });
  const padMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.82, depthWrite: false });

  let course = new THREE.Group();
  let cones: THREE.InstancedMesh;
  let stars: THREE.InstancedMesh;
  let pads: THREE.InstancedMesh;
  let bars: THREE.InstancedMesh;
  let clocks: THREE.InstancedMesh;
  let posts: THREE.InstancedMesh;
  let ramps: THREE.InstancedMesh;
  let rails: THREE.InstancedMesh;
  let boosts: THREE.InstancedMesh;
  let gantry: THREE.Group;
  /** How many of each item have been placed so far. */
  let placed = { cones: 0, stars: 0, gates: 0, hurdles: 0, ramps: 0, clocks: 0, boosts: 0, rails: 0 };
  let bumped: { i: number; age: number; push: number }[] = [];
  let tripped: { i: number; age: number }[] = [];
  let flying: { i: number; age: number; x: number; z: number; push: number }[] = [];
  let taken: { i: number; age: number }[] = [];
  let shake = 0;
  let widest = 56;
  let lean = 0;
  let stride = 0;
  let spin = 0;
  let cameraX = 0;

  const drop = () => {
    scene.remove(course);
    const owned = new Set<THREE.BufferGeometry | THREE.Material>();
    course.traverse((node) => {
      if (node instanceof THREE.InstancedMesh) node.dispose();
      else if (node instanceof THREE.Mesh) owned.add(node.geometry).add(node.material);
    });
    owned.forEach((item) => item.dispose());
  };

  /** Place whatever has been added to the course since last time. */
  const extend = (run: Run) => {
    const { course: data } = run;
    const since = <T,>(items: T[], from: number, each: (item: T, i: number) => void) => {
      for (let i = from; i < items.length; i++) each(items[i], i);
      return items.length;
    };
    // On a dark track, cones and bars are bright in the light and dim between.
    const { pools: spacing } = data;
    const tint = new THREE.Color();
    const light = (z: number) =>
      spacing ? Math.max(0, 1 - Math.abs((z % spacing) - spacing / 2) / 8.5) : 1;
    const lit = (z: number) => tint.setScalar(0.75 + 1.5 * light(z));

    placed = {
      hurdles: since(data.hurdles, placed.hurdles, (hurdle, i) => {
        matrix.makeScale(hurdle.hw * 2, 1, 1).setPosition(-hurdle.x, 0, hurdle.z);
        put(bars, i);
        if (spacing) color(bars, i, lit(hurdle.z));
        for (const side of [0, 1]) {
          place(posts, i * 2 + side, -hurdle.x + (side ? 1 : -1) * hurdle.hw, 0, hurdle.z);
          if (spacing) color(posts, i * 2 + side, tint);
        }
      }),
      ramps: since(data.ramps, placed.ramps, (ramp, i) => {
        matrix.makeScale(ramp.hw * 2, 1, 1).setPosition(-ramp.x, 0, ramp.z);
        put(ramps, i);
      }),
      clocks: since(data.clocks, placed.clocks, (clock, i) => place(clocks, i, -clock.x, 0, clock.z)),
      cones: since(data.cones, placed.cones, (cone, i) => {
        place(cones, i, -coneX(cone, run.z), 0, cone.z);
        if (spacing) color(cones, i, lit(cone.z));
      }),
      rails: since(
        data.cones.filter((cone) => cone.slide),
        placed.rails,
        (cone, i) => {
          matrix.makeScale(cone.slide!.range * 2 + 0.5, 1, 1).setPosition(-cone.x, 0.016, cone.z);
          put(rails, i);
        },
      ),
      boosts: since(data.boosts, placed.boosts, (strip, i) => {
        matrix.makeScale(strip.hw * 2, 1, 1).setPosition(-strip.x, 0.014, strip.z + BOOST_LENGTH / 2);
        put(boosts, i);
      }),
      stars: since(data.stars, placed.stars, (star, i) =>
        place(stars, i, -star.x, 0.85 + (star.y ?? 0), star.z),
      ),
      gates: since(data.gates, placed.gates, (gate, i) => {
        matrix.makeScale(gate.hw * 2, 1, 1).setPosition(-gate.x, 0.012, gate.z);
        put(pads, i);
        const glow = spacing ? 0.33 + 0.66 * light(gate.z) : 1;
        color(pads, i, tint.copy(gate.call === undefined ? PAD_IDLE : PAD_CALL).multiplyScalar(glow));
      }),
    };
  };

  const load = (run: Run) => {
    drop();
    course = new THREE.Group();
    const { course: data } = run;
    const { pools: spacing, stages } = data;
    const make = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number) => {
      const mesh = new THREE.InstancedMesh(geo, mat, stages ? ENDLESS_ROOM : Math.max(1, count));
      mesh.frustumCulled = false;
      // Hide every slot until something is placed in it.
      for (let i = 0; i < mesh.count; i++) place(mesh, i, 0, 0, 0, 0);
      course.add(mesh);
      return mesh;
    };
    cones = make(coneGeo, painted, data.cones.length);
    stars = make(starGeo, starMat, data.stars.length);
    pads = make(padGeo, padMat, data.gates.length);
    bars = make(barGeo, painted, data.hurdles.length);
    posts = make(postGeo, painted, data.hurdles.length * 2);
    ramps = make(rampGeo, painted, data.ramps.length);
    clocks = make(clockGeo, painted, data.clocks.length);
    boosts = make(boostGeo, boostMat, data.boosts.length);
    rails = make(railGeo, railMat, data.cones.filter((cone) => cone.slide).length);
    for (const mesh of [cones, bars, posts, ramps, clocks]) mesh.castShadow = true;
    placed = { cones: 0, stars: 0, gates: 0, hurdles: 0, ramps: 0, clocks: 0, boosts: 0, rails: 0 };
    extend(run);

    fill.intensity = (look.fill[2] as number) * (spacing ? 0.55 : 1);
    sun.intensity = look.sun[1] * (spacing ? 0.5 : 1);
    if (spacing) {
      const count = Math.ceil(data.length / spacing);
      const pools = new THREE.InstancedMesh(poolGeo, poolMat, count);
      pools.frustumCulled = false;
      for (let i = 0; i < count; i++) place(pools, i, 0, 0.01, (i + 0.5) * spacing);
      course.add(pools);
    }

    // An endless run meets slower skaters later, so have them ready.
    while (others.length < (stages ? 6 : Math.min(8, data.traffic.length))) {
      others.push(makeOther(others.length % 2 === 1, SHIRTS[others.length % SHIRTS.length]));
    }
    for (const { name } of data.rivals.slice(rivals.length)) {
      const rival = makeOther(false, RIVAL_SHIRTS[name]);
      rivals.push(rival);
      // Own copies, so fading the rival never fades anyone else.
      const copies = new Map<THREE.Material, THREE.Material>();
      rival.rig.root.traverse((node) => {
        if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
        const copy = copies.get(node.material) ?? node.material.clone();
        copies.set(node.material, copy);
        node.material = copy;
        rival.fade.add(copy);
      });
    }
    gantry = makeFinishGantry();
    // Stage arches are tall enough for the camera to pass under.
    gantry.scale.set(1.08, stages ? 1.7 : 1, 1);
    gantry.position.z = stages ? stages[0] : data.length;
    course.add(gantry);
    scene.add(course);
    bumped = [];
    flying = [];
    taken = [];
    tripped = [];
    shake = lean = stride = spin = cameraX = 0;
  };

  const react = (run: Run, event: GameEvent) => {
    const { cones: coneData, gates } = run.course;
    if (event.type === "hit") {
      const cone = coneData[event.index];
      const at = coneX(cone, run.z);
      flying.push({ i: event.index, age: 0, x: at, z: cone.z, push: at >= run.x ? 1 : -1 });
      shake = reducedMotion ? 0 : 0.35;
    } else if (event.type === "bump") {
      const at = trafficAt(run.course.traffic[event.index], run.z);
      bumped.push({ i: event.index, age: 0, push: at.x >= run.x ? 0.9 : -0.9 });
      shake = reducedMotion ? 0 : 0.35;
    } else if (event.type === "trip") {
      tripped.push({ i: event.index, age: 0 });
      shake = reducedMotion ? 0 : 0.35;
    } else if (event.type === "clear") {
      burst(-run.x, 0.5, run.z, 8, 0xffffff);
    } else if (event.type === "clock") {
      place(clocks, event.index, 0, 0, 0, 0);
      burst(-run.x, 1.2, run.z + 0.4, 14, 0x23d3c3);
    } else if (event.type === "boost") {
      burst(-run.x, 0.4, run.z, 12, 0x4be3ff);
    } else if (event.type === "link") {
      burst(-run.x, 1, run.z, 14, 0xffc21f);
    } else if (event.type === "star") {
      taken.push({ i: event.index, age: 0 });
      burst(-run.x, 0.9 + run.y, run.z + 0.4, 5, 0xffd34d);
    } else if (event.type === "graze") {
      const cone = coneData[event.index];
      burst(-(coneX(cone, run.z) + run.x) / 2, 0.25, run.z, 8, 0xffffff);
    } else if (event.type === "gate" || event.type === "miss") {
      color(pads, event.index, event.type === "gate" ? PAD_HIT : PAD_MISS);
      if (event.type === "miss") {
        const gate = gates[event.index];
        matrix.makeScale(gate.hw * 0.7, 1, 0.5).setPosition(-gate.x, 0.012, gate.z);
        put(pads, event.index);
      }
    } else if (event.type === "passed" || event.type === "stage") {
      burst(-1.6, 2.6, run.z + 2, 24, 0xffc21f);
      burst(1.6, 2.6, run.z + 2, 24, 0x36e08a);
    }
  };

  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    camera.aspect = w / h;
    // On a tall phone, widen the lens until the whole track fits.
    const fit = THREE.MathUtils.radToDeg(2 * Math.atan(0.37 / camera.aspect));
    widest = camera.fov = Math.min(80, Math.max(54, fit));
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(container);

  // Drop detail when frames stay slow, rather than letting the game stutter.
  let slowTime = 0;
  const watchSpeed = (dt: number) => {
    if (dt > 0.1) return;
    slowTime = dt > 0.022 ? slowTime + dt : Math.max(0, slowTime - dt * 2);
    if (slowTime < 1.2) return;
    slowTime = 0;
    if (pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.4);
      renderer.setPixelRatio(pixelRatio);
      resize();
    } else if (sun.castShadow) {
      sun.castShadow = false;
    }
  };

  const frame = (run: Run, dt: number, now: number) => {
    watchSpeed(dt);
    const moving = run.status === "run" ? 1 : 0;
    const wx = -run.x;

    lean += (run.vx / 7 - lean) * Math.min(1, dt * 11);
    stride += dt * (3.4 + run.speed * 0.28) * moving;
    const height = Math.max(0, run.y - (run.ramp >= 0 ? RAMP_HEIGHT : 0));
    const air = run.air ? Math.min(1, height / 0.5) : 0;
    spin = run.air ? spin + dt * Math.PI * 2.9 : 0;
    roll(skater, stride, -lean, air);
    skater.root.position.set(wx, run.y, run.z);
    const heading = Math.atan2(-run.vx, run.speed) * 0.75;
    skater.root.rotation.set(0, reducedMotion ? heading : heading + Math.min(spin, Math.PI * 2), lean * 0.3);
    skater.root.visible = run.safe <= 0 || run.status !== "run" || Math.floor(now / 90) % 2 === 0;
    contact.position.set(wx, 0.02, run.z);
    contact.scale.setScalar(Math.max(0.45, 1 - run.y * 0.35));

    court.position.z = run.z + FLOOR / 2 - 14;
    courtTexture.offset.y = (court.position.z / TILE) % 1;
    ground.position.z = run.z + 90;
    hallEnd.position.set(0, 12, run.z + 118);
    skyline.position.set(seaside ? 104 : 0, 0, run.z + 120);
    if (seaside) {
      const left = run.course.time
        ? Math.min(1, run.clock / run.course.time)
        : 1 - 0.5 * Math.min(1, run.z / (run.course.rise ?? run.course.length));
      sea.position.z = run.z;
      sunDisc.position.set(-34, -5 + left * 15, 122);
    }
    sun.position.set(wx + 9, 15, run.z - 5);
    sun.target.position.set(wx, 0, run.z + 5);

    for (const { mesh, count, step, x, size, paired, turn, cheer } of scenery) {
      const rows = paired ? count / 2 : count;
      const period = rows * step;
      for (let i = 0; i < count; i++) {
        const base = (paired ? Math.floor(i / 2) : i) * step;
        const z = base + Math.ceil((run.z - 14 - base) / period) * period;
        const hop = cheer && !reducedMotion ? Math.max(0, Math.sin(now / 170 + i * 1.9)) * 0.14 : 0;
        const ry = turn ? turn(i) : paired || step > 20 ? 0 : i * 1.7;
        place(mesh, i, x(i), hop, z, size, 0, ry);
      }
    }

    if (night) sea.position.z = run.z;
    // The stage arch moves on once the camera is through it.
    const { stages } = run.course;
    if (stages) gantry.position.z = stages.find((z) => z > run.z - 9) ?? 0;
    run.course.cones.forEach((cone, i) => {
      if (!cone.slide || run.coneDone[i] === 1) return;
      if (cone.z < run.z - 5 || cone.z > run.z + VIEW) return;
      place(cones, i, -coneX(cone, run.z), 0, cone.z);
    });
    others.forEach((other) => show(other, 0, 0, 0, false));
    bumped.forEach((knock) => (knock.age += dt));
    run.course.traffic.forEach((slow, i) => {
      const at = trafficAt(slow, run.z);
      const gap = at.z - run.z;
      if (gap < -6 || gap > 62) return;
      const other = others[i % others.length];
      // A bump shoves them aside, so the player never slides through anyone.
      const knock = bumped.find((item) => item.i === i);
      const wobble = knock ? Math.sin(knock.age * 22) * 0.3 * Math.max(0, 1 - knock.age / 0.7) : 0;
      const x = at.x + (knock ? knock.push * Math.min(1, knock.age / 0.15) : 0);
      const drift = trafficAt(slow, run.z + 1).x - at.x;
      roll(other.rig, stride * 0.7 + i * 1.3, -drift * 5, 0);
      show(other, -Math.max(-3.1, Math.min(3.1, x)), 0, at.z, true);
      other.rig.root.rotation.set(0, Math.atan2(-drift * 2.5, 1) * 0.8, wobble);
    });
    run.course.rivals.forEach((data, i) => {
      const other = rivals[i];
      const z = run.rivalZ[i];
      const gap = z - run.z;
      const { x, y } = rivalAt(run.course, data, z);
      const drift = rivalAt(run.course, data, z + 1).x - x;
      roll(other.rig, stride + 1.6 * (i + 1), -drift * 3, Math.min(1, Math.max(0, y - RAMP_HEIGHT * 0.5) / 0.5));
      show(other, -x, y, z, gap > -5 && gap < 70);
      // There is no contact, so they turn see-through when they overlap the player.
      const near = Math.hypot(x - run.x, gap, y - run.y);
      const opacity = Math.min(1, Math.max(0.25, (near - 0.45) / 0.45));
      other.fade.forEach((material) => {
        material.transparent = opacity < 1;
        material.opacity = opacity;
      });
      other.rig.root.rotation.set(0, Math.atan2(-drift, 1) * 0.75, drift * 0.35);
    });

    run.course.stars.forEach((star, i) => {
      if (run.starDone[i] || star.z < run.z - 4 || star.z > run.z + VIEW) return;
      const bob = reducedMotion ? 0 : Math.sin(now / 260 + i) * 0.06;
      place(stars, i, -star.x, 0.85 + (star.y ?? 0) + bob, star.z, 1, 0, reducedMotion ? 0 : now / 420 + i * 0.5);
    });
    taken = taken.filter((item) => {
      item.age += dt;
      const star = run.course.stars[item.i];
      const t = Math.min(1, item.age / 0.2);
      place(stars, item.i, -star.x, 0.85 + (star.y ?? 0) + t * 1.1, star.z + t * 1.5, t < 1 ? 1 - t * 0.6 : 0);
      return t < 1;
    });
    flying = flying.filter((item) => {
      item.age += dt;
      const t = item.age;
      place(
        cones,
        item.i,
        -(item.x + item.push * 5 * t),
        Math.max(0, 5.5 * t - 9 * t * t),
        item.z + 13 * t,
        t < 1.1 ? 1 : 0,
        7 * t,
        0,
        6 * t,
      );
      return t < 1.1;
    });
    tripped = tripped.filter((item) => {
      item.age += dt;
      const t = Math.min(1, item.age / 0.5);
      const hurdle = run.course.hurdles[item.i];
      // Knocked off its posts: the bar tumbles forward onto the track.
      quat.setFromEuler(euler.set(t * 5, 0, 0));
      matrix.compose(
        position.set(-hurdle.x, 0.3 * Math.sin(t * Math.PI), hurdle.z + t * 2.4),
        quat,
        scaling.set(hurdle.hw * 2, 1, 1).multiplyScalar(t < 1 ? 1 : 0),
      );
      put(bars, item.i);
      return t < 1;
    });
    sparkState.forEach((spark, i) => {
      spark.life = Math.max(0, spark.life - dt);
      spark.v.y -= 9 * dt;
      spark.p.addScaledVector(spark.v, dt);
      place(sparks, i, spark.p.x, spark.p.y, spark.p.z, spark.life * 1.8);
    });

    shake = Math.max(0, shake - dt);
    cameraX += (wx * 0.62 - cameraX) * Math.min(1, dt * 9);
    const jolt = shake * 0.5;
    camera.position.set(
      cameraX + Math.sin(now / 17) * jolt,
      4.05 + Math.cos(now / 13) * jolt * 0.6,
      run.z - 6.3,
    );
    if (!reducedMotion && run.course.boosts.length) {
      camera.fov = widest + run.boost * 26;
      camera.updateProjectionMatrix();
    }
    camera.up.set(reducedMotion ? 0 : -lean * 0.05, 1, 0);
    camera.lookAt(cameraX * 0.7, 0.5, run.z + 8.5);
    renderer.render(scene, camera);
  };

  const dispose = () => {
    observer.disconnect();
    drop();
    const owned = new Set<{ dispose: () => void }>([
      coneGeo,
      starGeo,
      barGeo,
      postGeo,
      rampGeo,
      clockGeo,
      boostGeo,
      boostMat,
      endTexture,
      railGeo,
      railMat,
      poolGeo,
      poolMat,
      poolTexture,
      lampMat,
      sunDisc.geometry,
      sunDisc.material,
      padGeo,
      starMat,
      padMat,
      painted,
      skyTexture,
      courtTexture,
      contactTexture,
      sun.shadow,
    ]);
    scene.traverse((node) => {
      if (node instanceof THREE.InstancedMesh) owned.add(node);
      if (!(node instanceof THREE.Mesh || node instanceof THREE.Points)) return;
      owned.add(node.geometry);
      for (const material of [node.material].flat()) owned.add(material);
    });
    owned.forEach((item) => item.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };

  return { load, extend, react, frame, dispose };
}
