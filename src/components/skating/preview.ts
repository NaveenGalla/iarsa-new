import {
  Scene,
  Quaternion,
  Euler,
  WebGLRenderer,
  PerspectiveCamera,
  HemisphereLight,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  ShadowMaterial,
  PCFShadowMap,
  Material,
  BufferGeometry,
} from "three";
import { buildSkater, group } from "./model";
import { spin, weave, count, spacing, smooth } from "./movement";
import { addCone, shadowMap } from "./rink";

export function preview(canvas: HTMLCanvasElement, artistic: boolean) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(29, 1, 0.1, 20);
  const skater = buildSkater(artistic);
  scene.add(skater.root);
  const key = new DirectionalLight(0xffefde, 2.45);
  key.position.set(4, 5, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -2,
    right: 2,
    bottom: -2,
    top: 2,
    near: 1,
    far: 12,
  });
  key.shadow.normalBias = 0.006;
  const rim = new DirectionalLight(artistic ? 0xffd98d : 0xb9ffff, 4.4);
  rim.position.set(-2, 2, -3);
  scene.add(key, rim, new HemisphereLight(0xe1efff, 0xffd2a3, 1.5));
  const ground = new Mesh(
    new PlaneGeometry(30, 30),
    new ShadowMaterial({ opacity: 0.22, color: 0x1d0d0a }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const texture = shadowMap();
  const plane = new PlaneGeometry(1, 1);
  function contact(width: number, depth: number) {
    const mark = new Mesh(
      plane,
      new MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      }),
    );
    mark.rotation.x = -Math.PI / 2;
    mark.scale.set(width, depth, 1);
    scene.add(mark);
    return mark;
  }
  const feet = skater.limbs.map(() => contact(0.36, 0.56));
  const lane = group(scene);
  // Ground markings give the skates a fixed reference in the tracking shot.
  const paint = new MeshBasicMaterial({
    color: 0xfff7dc,
    transparent: true,
    opacity: artistic ? 0.48 : 0.31,
    depthWrite: false,
  });
  if (artistic) {
    for (const radius of [0.76, 1.21, 1.26]) {
      const ring = new Mesh(
        new RingGeometry(radius - 0.014, radius, 128),
        paint,
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.001;
      scene.add(ring);
    }
  } else {
    for (const side of [-1, 1]) {
      const line = new Mesh(plane, paint);
      line.rotation.x = -Math.PI / 2;
      line.scale.set(0.016, 24, 1);
      line.position.set(side * 0.91, 0.001, 0);
      lane.add(line);
    }
  }
  if (!artistic)
    for (let i = -4; i <= 6; i++) {
      for (const side of [-1, 1]) {
        const tick = new Mesh(plane, paint);
        tick.rotation.x = -Math.PI / 2;
        tick.scale.set(0.13, 0.022, 1);
        tick.position.set(0.845 * side, 0.001, i * spacing);
        lane.add(tick);
      }
      const cone = addCone(lane, i * spacing);
      const mark = contact(0.29, 0.29);
      mark.position.y = 0.002;
      cone.add(mark);
    }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(
      Math.min(
        Math.max(1.5, devicePixelRatio),
        2,
        Math.sqrt(1050000 / (w * h)),
      ),
    );
    renderer.setSize(w, h, false);
    const aim = artistic ? 1.025 : 0.98;
    camera.aspect = w / h;
    camera.position.set(
      artistic ? 0 : -1.91,
      artistic ? 1.41 : 1.53,
      artistic ? 4.92 : 4.45,
    );
    if (camera.aspect < 0.99) camera.position.multiplyScalar(1.04);
    camera.lookAt(0, aim, 0);
    camera.setViewOffset(w, h, 0, 0, w, h);
    camera.updateProjectionMatrix();
  }
  const parentRotation = new Quaternion(),
    gaze = new Euler();
  function draw(
    progress: number,
    x: number,
    y: number,
    seconds: number,
    eyeX = x,
    eyeY = y,
    attention = 0,
  ) {
    const sway = Math.sin(seconds * 1.65);
    if (artistic) {
      // A controlled spiral with an open chest so the skater can spot the viewer.
      const reach = Math.sin(Math.PI * progress);
      spin(skater, 0.26 - 0.18 * reach + 0.005 * sway, true);
      skater.root.rotation.y = -0.66 + 0.56 * (progress - 0.5) + 0.11 * x;

      skater.root.position.x = 0.12 * (progress - 0.5);
      skater.tail.rotation.set(
        -0.17 + 0.09 * sway,
        -0.64 - 0.27 * x,
        0.1 * sway,
      );
    } else {
      const phase = progress * 3.5 + 0.035 * sway + 0.16 * x;
      const distance = weave(skater, (phase + 0.65) / (count + 0.3));
      skater.root.position.z = 0;
      lane.position.z = -distance;
    }
    // Solve in camera space so a bank or pivot doesn't drag the gaze off target.
    skater.body.getWorldQuaternion(parentRotation);
    gaze.set(
      0.038 + 0.221 * y,
      (artistic ? 0 : -0.425) + 0.62 * x,
      -0.09 * x + 0.028 * sway,
      "YXZ",
    );
    skater.head.quaternion
      .setFromEuler(gaze)
      .premultiply(parentRotation.invert());
    const blink = Math.max(
      0,
      1 - Math.abs(((seconds + (artistic ? 0 : 1.2)) % 4.3) - 3.7) / 0.115,
    );
    skater.look(
      eyeX,
      eyeY,
      blink,
      0.27 + 0.52 * attention + 0.15 * Math.sin(seconds * 1.41),
    );
    skater.limbs.forEach(({ foot }, i) => {
      const mark = feet[i];
      foot.getWorldPosition(mark.position);
      mark.material.opacity = 1 - smooth(0.16, 0.42, mark.position.y);
      mark.position.y = 0.003;
      mark.rotation.z = artistic ? skater.root.rotation.y : foot.rotation.y;
    });
    renderer.render(scene, camera);
  }
  function dispose() {
    const geometries = new Set<BufferGeometry>(),
      materials = new Set<Material>();
    scene.traverse((node) => {
      if (node instanceof Mesh) {
        geometries.add(node.geometry);
        materials.add(node.material);
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    texture.dispose();
    key.shadow.dispose();
    renderer.dispose();
  }
  return { resize, draw, dispose };
}
