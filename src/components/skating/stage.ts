import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  HemisphereLight,
  DirectionalLight,
  PCFShadowMap,
  PlaneGeometry,
  Mesh,
  ShadowMaterial,
  MeshBasicMaterial,
  BufferGeometry,
  Material,
  Group,
} from "three";
import { wheelTrails } from "./trails";
import { buildSkater, group } from "./model";
import { spin, weave, smooth, count, spacing } from "./movement";

import { addCone, shadowMap } from "./rink";
export function makeStage(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(31, 1, 0.1, 25);
  const dancer = buildSkater(true),
    racer = buildSkater(false);
  const floor = group(scene),
    lane = group(scene);
  floor.add(dancer.root);
  lane.add(racer.root);
  const spiralLight = wheelTrails(floor, dancer, true);
  const slalomLight = wheelTrails(group(lane), racer, false);
  const cones = Array.from({ length: count }, (_, i) =>
    addCone(lane, i * spacing),
  );
  // Painted court ticks provide a fixed reference for the moving camera.
  const tick = new PlaneGeometry(0.032, 0.23);
  const marks = new MeshBasicMaterial({
    color: 0xf4dfba,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  for (let i = -2; i < count + 2; i++) {
    for (const side of [-1, 1]) {
      const line = new Mesh(tick, marks);
      line.rotation.x = -Math.PI / 2;
      line.position.set(side * 0.98, 0.001, spacing * i);
      lane.add(line);
    }
  }
  const key = new DirectionalLight(0xffe0c7, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -3,
    right: 3,
    top: 3,
    bottom: -3,
    near: 0.1,
    far: 14,
  });
  key.shadow.normalBias = 0.006;
  key.shadow.bias = -0.00018;
  key.shadow.radius = 3;
  const fill = new DirectionalLight(0xc4d6ff, 1.48);
  fill.position.set(-3, 4, 2);
  const rim = new DirectionalLight(0xff7197, 5.4);
  rim.position.set(3, 1, -5);
  scene.add(
    key,
    key.target,
    fill,
    rim,
    new HemisphereLight(0x90baff, 0xff947f, 1.36),
  );
  const ground = new Mesh(
    new PlaneGeometry(45, 45),
    new ShadowMaterial({ opacity: 0.43, color: 0x180c11 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const texture = shadowMap();
  const plane = new PlaneGeometry(1, 1);
  function shadow(parent: Group | Scene, width: number, length: number) {
    const mesh = new Mesh(
      plane,
      new MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.set(width, length, 1);
    parent.add(mesh);
    return mesh;
  }
  for (const cone of cones) shadow(cone, 0.21, 0.21).position.y = 0.001;
  const contacts = [dancer, racer].map((skater) =>
    skater.limbs.map(() => shadow(scene, 0.21, 0.43)),
  );
  let width = 0,
    height = 0;
  function draw(discipline: number, value: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.6, Math.sqrt(2300000 / (w * h))),
      );
      renderer.setSize(w, h, false);
    }
    const ratio = w / h;
    const solo = discipline !== 0;
    const unit = (t: number) => Math.min(1, Math.max(t, 0));
    const artistic = unit((value - 0.04) / (solo ? 0.96 : 0.54));
    const slalom = unit(
      (value - (solo ? 0.04 : 0.515)) / (solo ? 0.96 : 0.485),
    );
    const change = solo ? discipline - 1 : smooth(0.455, 0.585, value);
    const mix = (a: number, b: number) => a + (b - a) * change;
    spiralLight.value = artistic;
    slalomLight.value = slalom;
    rim.color.setRGB(mix(1, 0.09), mix(0.15, 0.81), mix(0.34, 1));
    // Camera moves between two parallel lanes while both routines continue.
    const portrait = ratio < 0.95;
    const arc = mix(-0.17 + 0.39 * artistic, 0.52 - 0.18 * slalom);
    const distance = mix(
      5.42 - 0.26 * Math.sin(Math.PI * artistic),
      4.79 + 0.12 * Math.cos(2 * Math.PI * slalom),
    );
    const range = Math.max(distance, mix(3.63, 3.85) / ratio);
    const aim = mix(0.878, 0.765);
    const anchor = portrait ? 0.759 : 0.837;
    const span = range * 0.55465 * ratio;
    const offset = (u: number) =>
      u * 1.93 + Math.max(0, span * 0.6 - 0.72) * smooth(0.51, 1, u);
    function positionLane(track: Group, x: number) {
      track.position.set(x * Math.cos(arc), 0, -x * Math.sin(arc));
    }
    positionLane(floor, -offset(change));
    positionLane(lane, offset(1 - change));
    floor.visible = change < 1;
    lane.visible = change > 0;
    if (floor.visible) spin(dancer, artistic);
    if (lane.visible) {
      const travel = weave(racer, slalom);
      lane.position.z -= travel;
      for (const child of lane.children) {
        if (child instanceof Mesh) {
          const dz = child.position.z - travel;
          child.visible = dz > -3.5 && dz < 3.5;
        }
      }
      for (const cone of cones) {
        const dz = cone.position.z - travel;
        const weight = smooth(-5.5, -3.4, dz) * (1 - smooth(2.3, 3.55, dz));
        cone.visible = weight > 0;
        if (cone.visible)
          for (const part of cone.children) {
            if (part instanceof Mesh) {
              part.material.transparent = true;
              part.material.opacity = weight;
              part.castShadow = weight > 0.35;
            }
          }
      }
    }
    for (const [index, skater] of [dancer, racer].entries()) {
      const visible = index === 0 ? floor.visible : lane.visible;
      skater.limbs.forEach(({ foot }, i) => {
        const mark = contacts[index][i];
        mark.visible = visible;
        if (!visible) return;
        foot.getWorldPosition(mark.position);
        mark.material.opacity = 1 - smooth(0.16, 0.42, mark.position.y);
        mark.position.y = 0.003;
        mark.rotation.z =
          index === 0 ? skater.root.rotation.y : foot.rotation.y;
      });
    }
    camera.clearViewOffset();
    camera.position.set(
      Math.sin(arc) * range,
      aim + mix(0.34, -0.14),
      Math.cos(arc) * range,
    );
    camera.lookAt(0, aim, 0);
    camera.setViewOffset(
      w,
      h,
      0,
      h * (0.5 + aim / (range * 0.55465) - anchor),
      w,
      h,
    );
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  function dispose() {
    const geometry = new Set<BufferGeometry>(),
      materials = new Set<Material>();
    scene.traverse((node) => {
      if (node instanceof Mesh) {
        geometry.add(node.geometry);
        materials.add(node.material);
      }
    });
    geometry.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    texture.dispose();
    key.shadow.dispose();
    renderer.dispose();
  }
  return { draw, dispose };
}
