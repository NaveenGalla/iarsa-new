import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";
import type { Skater } from "./model";
import { spin, weave } from "./movement";

// Sample the choreography once in lane coordinates. Scrubbing backwards shows
// exactly the same exposure at each pose, independent of scroll speed or FPS.
export function wheelTrails(parent: Group, skater: Skater, artistic: boolean) {
  const strips = artistic
    ? [skater.wheels[4]]
    : [skater.wheels[0], skater.wheels[4]];
  const paths = strips.map(() => [] as Vector3[]);
  const samples = 240;
  for (let i = 0; i <= samples; i++) {
    if (artistic) spin(skater, i / samples);
    else weave(skater, i / samples);
    strips.forEach((wheel, j) =>
      paths[j].push(wheel.getWorldPosition(new Vector3())),
    );
  }
  const progress = { value: 0 };
  const material = new ShaderMaterial({
    uniforms: {
      progress,
      span: { value: artistic ? 0.089 : 0.23 },
      tint: { value: new Color(artistic ? 0xff638c : 0x36e9ff) },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    vertexShader: `
    attribute vec3 tangentPath;
    varying vec2 strip;
    void main(){
      strip=uv;
      vec4 center=modelViewMatrix*vec4(position,1.);
      vec2 direction=(modelViewMatrix*vec4(tangentPath,0.)).xy;
      center.xy+=normalize(vec2(-direction.y,direction.x)+vec2(.000001))*uv.y*.046;
      gl_Position=projectionMatrix*center;
    }`,
    fragmentShader: `
    uniform float progress,span;
    uniform vec3 tint;
    varying vec2 strip;
    void main(){
      float age=(progress-strip.x)/span;
      if(age<0.||age>1.)discard;
      float d=abs(strip.y);
      float glow=pow(1.-d,3.);
      float core=1.-smoothstep(.015,.12,d);
      float alpha=(core*.75+glow*.44)*(1.-smoothstep(0.,1.,age));
      gl_FragColor=vec4(mix(tint,vec3(1.),core*.58),alpha);
      #include <colorspace_fragment>
    }`,
  });
  for (const path of paths) {
    const vertices: number[] = [],
      tangents: number[] = [],
      uv: number[] = [],
      indices: number[] = [];
    path.forEach((point, i) => {
      const v = new Vector3()
        .subVectors(path[Math.min(samples, i + 1)], path[Math.max(0, i - 1)])
        .normalize();
      for (const side of [-1, 1]) {
        vertices.push(point.x, point.y, point.z);
        tangents.push(v.x, v.y, v.z);
        uv.push(i / samples, side);
      }
      const a = 2 * i;
      if (i < samples) indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.setAttribute(
      "tangentPath",
      new Float32BufferAttribute(tangents, 3),
    );
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    parent.add(new Mesh(geometry, material));
  }
  return progress;
}
