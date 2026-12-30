import * as T from "three";
import { mergeGeometries } from "../any-city/vendor/utils/BufferGeometryUtils.js";
import {
  centre,
  ground,
  height,
  finish,
  gates,
  lips,
  section,
  clamp,
} from "./piste.js";
const { sin, cos, PI } = Math;
let seed = 71;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d"),
    grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [x, a] of [
    [0, 1],
    [0.08, 0.94],
    [0.17, 0.54],
    [0.38, 0.19],
    [1, 0],
  ])
    grad.addColorStop(x, "rgba(255,255,255," + a + ")");
  c.fillStyle = grad;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
function firGeometry() {
  const parts = [],
    dummy = new T.Object3D();
  function append(g, color, x, y, z, w, h, d, yaw = 0, tilt = 0) {
    dummy.rotation.set(tilt, yaw, 0, "YXZ");
    dummy.scale.set(w, h, d);
    dummy.position.set(x, y, z);
    dummy.updateMatrix();
    const c = new T.Color(color);
    const a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g.applyMatrix4(dummy.matrix));
  }
  append(
    new T.CylinderGeometry(0.003, 0.019, 0.96, 6).toNonIndexed(),
    0x48322a,
    0,
    0.48,
    0,
    1,
    1,
    1,
  );
  for (let layer = 0; layer < 12; layer++) {
    const y = 0.17 + layer * 0.071,
      r = (1.06 - y) * 0.245;
    for (let j = 0; j < 7; j++) {
      const az = layer * 1.01 + (j * PI * 2) / 7;
      const len = r * (0.7 + rand() * 0.46);
      const x = sin(az) * len * 0.53,
        z = cos(az) * len * 0.53;
      append(
        new T.OctahedronGeometry(),
        0x172b27,
        x,
        y,
        z,
        len * 0.289,
        0.03,
        len * 0.68,
        az,
        0.41,
      );
      append(
        new T.OctahedronGeometry(),
        0xe2ebf5,
        x,
        y + 0.027,
        z,
        len * 0.255,
        0.024,
        len * 0.63,
        az,
        0.4,
      );
      for (const dir of [-1, 1]) {
        const phi = az + dir * 0.54;
        append(
          new T.OctahedronGeometry(),
          0x233d37,
          x + sin(phi) * len * 0.29,
          y - 0.012,
          z + cos(phi) * len * 0.29,
          len * 0.16,
          0.028,
          len * 0.46,
          phi,
          0.61,
        );
        append(
          new T.OctahedronGeometry(),
          0xf8fdff,
          x + sin(phi) * len * 0.29,
          y + 0.011,
          z + cos(phi) * len * 0.29,
          len * 0.139,
          0.016,
          len * 0.45,
          phi,
          0.55,
        );
      }
    }
  }
  const result = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return result;
}
function batches(parent) {
  const sets = new Map(),
    obj = new T.Object3D();
  function add(
    geometry,
    material,
    color,
    x,
    y,
    z,
    w,
    h,
    d,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (!sets.has(geometry)) sets.set(geometry, []);
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz, "YXZ");
    obj.updateMatrix();
    sets
      .get(geometry)
      .push({
        matrix: obj.matrix.clone(),
        material,
        color: new T.Color(color),
      });
  }
  function finish() {
    for (const [geo, list] of sets) {
      const mesh = new T.InstancedMesh(geo, list[0].material, list.length);
      list.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
  return { add, finish };
}
export function buildVillage(scene, snow, lodge, atlas, treeMap) {
  const cubes = new T.BoxGeometry(),
    bulbs = cubes.clone(),
    roof = new T.ConeGeometry(1, 1, 4),
    arch = new T.CylinderGeometry(1, 1, 1, 12),
    granite = new T.SphereGeometry(1, 13, 9);
  const standard = new T.MeshStandardMaterial({ roughness: 0.71 }),
    lamp = new T.MeshBasicMaterial({ color: 0xfff0ac });
  const fir = firGeometry(),
    plane = new T.PlaneGeometry(1, 1),
    needles = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
    });
  const cards = new T.MeshBasicMaterial({
    map: treeMap,
    side: T.DoubleSide,
    alphaTest: 0.38,
    color: 0xbbcadc,
  });
  // Cut foreground obstacles out of the chase view once the racer passes.
  // Leave the shadow pass intact and keep the piste visible down to the skis.
  const tail = new T.Plane(new T.Vector3(0, 0, -1), 0);
  for (const m of [standard, cards, lamp, needles]) m.clippingPlanes = [tail];
  const glow = glowTexture(),
    halo = new T.SpriteMaterial({
      map: glow,
      transparent: true,
      color: 0xffb152,
      opacity: 0.94,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    });
  const smoke = Array.from(
    { length: 6 },
    (_, i) =>
      new T.SpriteMaterial({
        map: glow,
        color: 0xfff2e7,
        transparent: true,
        opacity: 0.48 - i * 0.058,
        depthWrite: false,
      }),
  );
  atlas.flipY = false;
  atlas.anisotropy = 4;
  // The Cycles combined pass contains static indirect light, shadows and the window emission.
  const timber = new T.MeshBasicMaterial({ map: atlas });
  const chunks = [];
  const ice = 0xfcfdff,
    iron = 0x252737,
    stone = 0xbeb0a4;
  const hazards = [];
  for (let i = 2; i < gates.length; i++) {
    const a = gates[i - 1],
      b = gates[i],
      s = a.s + 18;
    if (lips.some((l) => Math.abs(l - s) < 16)) continue;
    hazards.push({
      s,
      x: (a.x + b.x) * 0.5 + (i % 2 ? 1 : -1) * 3.95,
      tree: i % 3 === 0,
    });
  }
  for (let first = -36; first < finish + 180; first += 36) {
    const parent = new T.Group();
    scene.add(parent);
    const { add, finish: commit } = batches(parent);
    const box = (...args) => add(cubes, standard, ...args);
    const puffs = [],
      trees = [],
      halos = [];
    const within = (s) => s >= first && s < first + 36;
    const close = section(first, 36, snow.material),
      far = section(first, 36, snow.material, true);
    parent.add(close, far);
    function sprite(mat, x, y, z, w) {
      const node = new T.Sprite(mat);
      node.position.set(x, y, z);
      node.scale.setScalar(w);
      parent.add(node);
      return node;
    }
    function tree(x, s, h) {
      const foot = ground(s, clamp(x, -8.6, 8.6));
      foot.x = centre(s) + x;
      foot.y -= 0.49;
      trees.push({ foot, h, yaw: rand() * 6.28 });
    }
    function lampPost(side, s) {
      const p = ground(s, side * 7.65),
        x = p.x,
        y = p.y - 0.4,
        z = p.z;
      box(iron, x, y + 1.98, z, 0.11, 4.87, 0.11);
      box(iron, x - 0.43 * side, y + 4.18, z, 0.98, 0.08, 0.105);
      box(
        iron,
        x - 0.29 * side,
        y + 3.89,
        z,
        0.78,
        0.062,
        0.074,
        0,
        0,
        -side * 0.76,
      );
      const a = x - side * 0.82;
      box(iron, a, y + 4.07, z, 0.045, 0.29, 0.045);
      add(bulbs, lamp, ice, a, y + 3.66, z, 0.38, 0.53, 0.38);
      for (const dx of [-0.19, 0.19])
        for (const dz of [-0.19, 0.19])
          box(iron, a + dx, y + 3.67, z + dz, 0.032, 0.57, 0.032);
      box(iron, a, y + 3.37, z, 0.48, 0.07, 0.48);
      add(roof, standard, iron, a, y + 4.02, z, 0.463, 0.27, 0.463, 0, PI / 4);
      add(roof, standard, ice, a, y + 4.093, z, 0.4, 0.24, 0.4, 0, PI / 4);
      halos.push(sprite(halo, a, y + 3.66, z + 0.26, 4.5));
    }
    function church(x, s) {
      const y = height(s) + 0.45,
        z = -s;
      box(stone, x, y + 5.9, z, 5, 16.3, 5);
      for (let i = 0; i < 4; i++) {
        const t = (i * PI) / 2;
        for (let u of [-0.69, 0.69]) {
          const a = x + sin(t) * 2.51 + cos(t) * u,
            b = z + cos(t) * 2.51 - sin(t) * u;
          box(iron, a, y + 11.85, b, 0.94, 2.1, 0.08, 0, t);
          add(
            arch,
            standard,
            iron,
            a,
            y + 12.89,
            b,
            0.47,
            0.105,
            0.47,
            PI / 2,
            t,
          );
          for (let k = 0; k < 6; k++)
            box(
              0x514641,
              a + sin(t) * 0.04,
              y + 11.04 + k * 0.31,
              b + cos(t) * 0.04,
              0.93,
              0.055,
              0.064,
              0,
              t,
            );
        }
      }
      for (const v of [8.14, 10.38, 14.07]) {
        box(0x756159, x, y + v - 0.18, z, 5.25, 0.25, 5.25);
        for (const d of [-1, 1])
          for (let i = -2; i < 3; i++) {
            box(
              0x8c766b,
              x + i * 0.96,
              y + v - 0.34,
              z + d * 2.52,
              0.16,
              0.29,
              0.26,
            );
          }
      }
      for (const d of [-1, 1]) {
        box(0xac9281, x + 2.32 * d, y + 4.4, z + 2.51, 0.28, 7, 0.21);
        box(0x483939, x + 1.14 * d, y + 5.88, z + 2.54, 0.59, 2, 0.15);
        add(
          arch,
          standard,
          iron,
          x + 1.14 * d,
          y + 6.84,
          z + 2.55,
          0.3,
          0.16,
          0.3,
          PI / 2,
        );
        box(0xffcb71, x + 1.14 * d, y + 5.88, z + 2.64, 0.35, 1.71, 0.04);
      }
      for (const v of [8.14, 10.38, 14.07])
        box(ice, x, y + v, z, 5.34, 0.19, 5.34);
      add(
        roof,
        standard,
        0x26374d,
        x,
        y + 19.31,
        z,
        4.08,
        10.42,
        4.08,
        0,
        PI / 4,
      );
      box(iron, x, y + 24.7, z, 0.091, 1.56, 0.091);
      box(iron, x, y + 24.98, z, 0.82, 0.075, 0.075);
      add(arch, standard, iron, x, y + 9.21, z + 2.55, 1, 0.1, 1, PI / 2);
      add(
        arch,
        standard,
        0xffddb2,
        x,
        y + 9.21,
        z + 2.61,
        0.91,
        0.095,
        0.91,
        PI / 2,
      );
      for (let i = 0; i < 12; i++)
        box(
          iron,
          x + 0.77 * sin((i * PI) / 6),
          y + 9.21 + 0.77 * cos((i * PI) / 6),
          z + 2.68,
          0.04,
          0.14,
          0.045,
          0,
          0,
          (-i * PI) / 6,
        );
      box(iron, x - 0.19, y + 9.45, z + 2.69, 0.08, 0.7, 0.06, 0, 0, 0.67);
      box(iron, x + 0.14, y + 9.37, z + 2.69, 0.09, 0.46, 0.06, 0, 0, -0.8);
    }
    const block = (first + 36) / 36;
    for (const side of [-1, 1]) {
      const town =
        side > 0
          ? [0, 1, 2, 3, 7, 8, 10, 13, 14, 15, 19, 20, 21, 22].includes(block)
          : [3, 4, 5, 9, 10, 11, 14, 17, 18, 19, 20, 22].includes(block);
      for (let j = 0; j < 3; j++) {
        const s = first + 6 + 12 * j,
          x = centre(s) + side * (12.9 + rand() * 1.25);
        if (block % 7 === 2 && j === 2 && side === 1) {
          church(centre(s) + 11, s);
          continue;
        }
        if (!town) continue;
        const h = 0.93 + 0.37 * rand(),
          wide = 0.88 + rand() * 0.13;
        const y = height(s, side * 7) + 0.15;
        add(
          lodge,
          timber,
          [0xffffff, 0xecd8ca, 0xdedff2][Math.floor(rand() * 3)],
          x,
          y,
          -s,
          wide,
          h,
          0.94,
          0,
          Math.atan((centre(s - 3) - centre(s + 3)) / 6),
        );
        if (rand() > 0.36)
          for (let k = 0; k < 6; k++) {
            const a = x + 1.8 + 0.42 * k;
            puffs.push([
              sprite(
                smoke[k],
                a,
                y + h * 11.74 + 0.68 * k,
                -s - 0.5,
                1.86 + k * 0.94,
              ),
              a,
              k,
            ]);
          }
      }
      for (let k = 0; k < 2; k++)
        lampPost(side, first + (side > 0 ? 5 : 12) + 18 * k);
      for (let i = 0; i < (town ? 5 : 13); i++)
        tree(
          side * (town ? 18 + rand() * 8 : 8.6 + rand() ** 2 * 11),
          first + rand() * 36,
          4 + rand() * 9,
        );
    }
    for (const { x, s, tree: isTree } of hazards)
      if (within(s)) {
        if (isTree) tree(x, s, 4.6);
        else {
          const p = ground(s, x);
          add(
            granite,
            standard,
            0x484255,
            p.x,
            p.y + 0.13,
            -s,
            1.16,
            0.94,
            0.91,
            0.12,
            0.43,
            0.34,
          );
          add(
            granite,
            standard,
            ice,
            p.x - 0.12,
            p.y + 0.62,
            -s,
            0.98,
            0.53,
            0.78,
            0.16,
            0.4,
            0.3,
          );
        }
      }
    for (const [i, g] of gates.entries())
      if (within(g.s)) {
        const color = i % 2 ? 0x104ea1 : 0xdd231c;
        for (const d of [-1, 1]) {
          const p = ground(g.s, g.x + d * g.width);
          box(iron, p.x, p.y + 1.15, p.z, 0.065, 2.53, 0.065);
          box(color, p.x + d * 0.445, p.y + 1.83, p.z, 0.9, 1.16, 0.056);
          for (const t of [-1, 1])
            box(
              ice,
              p.x + d * 0.45,
              p.y + 1.83 + t * 0.14,
              p.z + 0.038,
              0.526,
              0.115,
              0.042,
              0,
              0,
              t * d * 0.568,
            );
        }
      }
    for (const s of lips)
      if (within(s)) {
        for (const d of [-1, 1]) {
          const p = ground(s, d * 3.23);
          box(0xe66515, p.x, p.y + 0.34, p.z, 0.12, 1.05, 0.12);
          box(0xff9a32, p.x, p.y + 0.76, p.z, 0.51, 0.26, 0.08);
        }
      }
    if (within(finish)) {
      const { x, y, z } = ground(finish);
      for (const d of [-1, 1])
        box(0xa41f1d, x + 7.6 * d, y + 2, z, 0.49, 6, 0.45);
      for (let k = -9; k <= 9; k++)
        for (let j = 0; j < 2; j++)
          box(
            (k + j) % 2 ? iron : ice,
            x + k * 0.8,
            y + 4.54 - j * 0.8,
            z,
            0.8,
            0.8,
            0.33,
          );
    }
    commit();
    // Switch whole groves together, outside the detailed foreground.
    const branches = new T.InstancedMesh(fir, needles, trees.length);
    const distant = new T.InstancedMesh(plane, cards, trees.length * 2);
    const m = new T.Object3D();
    trees.forEach(({ foot, h, yaw }, i) => {
      m.position.copy(foot);
      m.rotation.y = yaw;
      m.scale.setScalar(h);
      m.updateMatrix();
      branches.setMatrixAt(i, m.matrix);
      m.position.y += h * 0.46;
      m.scale.set(h * 0.83, h * 1.09, 1);
      for (let k = 0; k < 2; k++) {
        m.rotation.y = yaw + (k * PI) / 2;
        m.updateMatrix();
        distant.setMatrixAt(2 * i + k, m.matrix);
      }
    });
    branches.castShadow = branches.receiveShadow = true;
    parent.add(branches, distant);
    chunks.push({ parent, first, branches, distant, puffs, halos, close, far });
  }
  return {
    hazards,
    update(s, time, quality) {
      tail.constant = 2.1 - s;
      for (const {
        parent,
        first,
        branches,
        distant,
        puffs,
        halos,
        close,
        far,
      } of chunks) {
        parent.visible =
          first < s + (quality ? 152 : 116) && first + 36 > s - 14;
        if (!parent.visible) continue;
        close.visible = first - s < 15;
        far.visible = !close.visible;
        branches.visible = first - s < (quality ? 34 : 10);
        distant.visible = true;
        for (const [puff, base, k] of puffs) {
          puff.visible = first - s < 70;
          if (puff.visible)
            puff.position.x = base + 0.23 * sin(time * 1.2 - 0.84 * k);
        }
        for (const h of halos)
          h.visible = -h.position.z - s < 75 && -h.position.z > s - 2;
      }
    },
  };
}
