import {
  Group,
  MeshPhongMaterial,
  DoubleSide,
  Mesh,
  CylinderGeometry,
  CanvasTexture,
} from "three";
import { group } from "./model";
export function addCone(scene: Group, z: number) {
  const cone = group(scene, 0, 0, z);
  const paint = new MeshPhongMaterial({
    color: 0xff5008,
    emissive: 0x7a1700,
    shininess: 22,
    side: DoubleSide,
  });
  const stripe = new MeshPhongMaterial({ color: 0xffe7c0 });
  function ring(
    top: number,
    bottom: number,
    y: number,
    h: number,
    band = false,
  ) {
    const part = new Mesh(
      new CylinderGeometry(top, bottom, h, 36, 1, !band),
      band ? stripe : paint,
    );
    part.position.y = y;
    part.castShadow = true;
    part.receiveShadow = true;
    cone.add(part);
  }
  ring(0.078, 0.084, 0.008, 0.016);
  ring(0.012, 0.069, 0.087, 0.15);
  ring(0.03, 0.035, 0.112, 0.012, true);
  ring(0.014, 0.014, 0.162, 0.004);
  return cone;
}

export function shadowMap() {
  const paper = document.createElement("canvas");
  paper.width = paper.height = 128;
  const ctx = paper.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#100505e0");
  gradient.addColorStop(0.55, "#10050583");
  gradient.addColorStop(1, "#10050500");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(paper);
}
