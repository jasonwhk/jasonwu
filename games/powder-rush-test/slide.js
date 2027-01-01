import * as T from "three";
import { clamp, ground } from "./piste.js?v=5";
const { sin } = Math;
// The avalanche is a bank of billowing snow. Its front rolls down behind
// the racer, and its dust overtakes them on both sides as it closes in.
export function avalanche(scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d");
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const a = rand() * 6.283,
      r = 34 * Math.sqrt(rand()),
      x = 64 + r * Math.cos(a),
      y = 64 + r * sin(a),
      size = 12 + rand() * 16;
    const shade = Math.round(138 + 117 * clamp((92 - y) / 62, 0, 1));
    const g = c.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, `rgba(${shade},${shade + 0},255,.5)`);
    g.addColorStop(1, `rgba(${shade},${shade},255,0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const group = new T.Group();
  scene.add(group);
  const puffs = (count) =>
    Array.from({ length: count }, (_, i) => {
      const node = new T.Sprite(
        new T.SpriteMaterial({ map, transparent: true, depthWrite: false }),
      );
      group.add(node);
      return { node, a: rand(), b: rand(), c: rand(), i };
    });
  const front = puffs(64),
    dust = puffs(26);
  return (p, menu, time) => {
    const gap = p.s - (p.slide ?? -1e3);
    group.visible = !menu && gap < 90;
    if (!group.visible) return;
    const caught = p.fall?.kind === "slide";
    // The front itself can only be seen while looking uphill.
    for (const { node, a, b, c: r, i } of front) {
      node.visible = !!p.lookBack;
      if (!node.visible) continue;
      const roll = (time * (0.35 + 0.4 * r) + a) % 1;
      const s = p.slide - 10 * b + 12 * roll;
      const side = ((i % 16) / 15 - 0.5) * 46 + 3 * sin(time + i);
      const at = ground(s, clamp(side, -8.5, 8.5));
      const size = 7 + 7 * r + 4 * b;
      node.position.set(
        at.x + side - clamp(side, -8.5, 8.5),
        at.y - 0.5 + 17 * b + 4 * sin(roll * 3.14),
        at.z,
      );
      node.scale.setScalar(size);
      node.material.rotation = (a - 0.5) * 0.9 + 0.3 * sin(time * 2 + i);
      node.material.color.setScalar(0.72 + 0.18 * b + 0.1 * r);
      node.material.opacity = 0.95 * sin(roll * 3.14) ** 0.4;
    }
    const near = caught ? 1.5 : clamp((46 - gap) / 40, 0, 1);
    for (const { node, a, b, c: r, i } of dust) {
      const age = (time * (0.7 + 0.5 * r) + a) % 1;
      node.visible = !p.lookBack && near > 0;
      if (!node.visible) continue;
      const side = i % 2 ? 1 : -1;
      const s = p.s - 9 + age * (8 + 17 * near);
      const x = side * (caught ? 7 * b : 10.5 - 4.2 * near * b);
      const at = ground(s, clamp(x, -8.5, 8.5));
      node.position.set(at.x, at.y + 0.4 + 2.6 * age * (0.5 + r), at.z);
      node.scale.setScalar(2.5 + 6 * age * (0.5 + near));
      node.material.rotation = a * 6.28 + time * side;
      node.material.opacity = clamp(near * 0.95, 0, 0.95) * (1 - age);
    }
  };
}
