import * as THREE from "three";

export function makeFloodlightTower(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshPhongMaterial({ color: 0x334155, shininess: 40 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 7.2, 8), poleMat);
  pole.position.y = 3.6;
  g.add(pole);

  const head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 0.28), lampMat);
  head.position.set(0, 7.2, 0);
  g.add(head);
  return g;
}

export function makeFinishGantry(): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshPhongMaterial({ color: 0x0f172a });
  const whiteMat = new THREE.MeshPhongMaterial({ color: 0xf8fafc });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xffbd18 });
  for (const sx of [-3.4, 3.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.28), darkMat);
    pillar.position.set(sx, 1.9, 0);
    g.add(pillar);
  }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.62, 0.34), goldMat);
  arch.position.set(0, 3.65, 0);
  g.add(arch);
  for (let i = 0; i < 12; i++) {
    const tile = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.56),
      i % 2 === 0 ? whiteMat : darkMat,
    );
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(-3.08 + i * 0.56, 0.015, 0);
    g.add(tile);
  }
  return g;
}
