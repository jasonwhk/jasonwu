import * as T from "../first-drop/vendor/three.module.js";
export const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
const { sin, cos, PI } = Math;
export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const routes = [
  {
    name: "Pine Pass",
    level: "Green · Easy",
    count: 16,
    gap: 44,
    width: 4,
    swing: 5,
    sky: ["#117fce", "#71dbfd", "#ffffd9"],
    rock: "#2266b1",
    shade: "#91b7e6",
    fog: "#cfebfc",
    snow: "#dcecff",
    fir: "#116674",
    light: "#fffffb",
  },
  {
    name: "Ember Ridge",
    level: "Red · Sport",
    count: 22,
    gap: 40,
    width: 3.4,
    swing: 6.5,
    sky: ["#5647ac", "#ff9685", "#ffdf89"],
    rock: "#995485",
    shade: "#e49baa",
    fog: "#ffd4c2",
    snow: "#ffe7de",
    fir: "#43355c",
    light: "#ffdfc5",
  },
  {
    name: "Polar Peak",
    level: "Black · Expert",
    count: 28,
    gap: 36,
    width: 2.9,
    swing: 7.8,
    sky: ["#090c37", "#194886", "#57cbbf"],
    rock: "#1c3677",
    shade: "#4677b7",
    fog: "#759fe6",
    snow: "#bdd9ff",
    fir: "#122751",
    light: "#aed7ff",
  },
];
const red = 0xff3322,
  navy = 0x112545,
  gold = 0xffbe11,
  white = 0xfffaff;
function sky(r) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1200;
  const c = canvas.getContext("2d"),
    rand = random(742);
  function poly(color, ...points) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function disc(x, y, size, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, size, 0, PI * 2);
    c.fill();
  }
  const g = c.createLinearGradient(0, 0, 0, 595);
  r.sky.forEach((v, i) => g.addColorStop(i * 0.5, v));
  c.fillStyle = g;
  c.fillRect(0, 0, 2048, 1200);
  if (r === routes[2]) {
    for (let i = 0; i < 650; i++)
      disc(rand() * 2048, rand() * 510, rand() * 2, "#ffffed");
    for (let i = 0; i < 2048; i++) {
      const y = 260 + 80 * sin(i * 0.006) + 45 * sin(i * 0.012);
      const a = c.createLinearGradient(i, y - 160, i, y);
      a.addColorStop(0, "#39ffd200");
      a.addColorStop(1, "#4cffbf88");
      c.fillStyle = a;
      c.fillRect(i, y - 160, 1, 160);
    }
  }
  const glow = c.createRadialGradient(1220, 310, 36, 1220, 310, 182);
  glow.addColorStop(0, "#fff9cbae");
  glow.addColorStop(1, "#fffaaa00");
  disc(1220, 310, 182, glow);
  disc(1220, 310, 49, "#fffde4");
  for (let i = 0; i < 22; i++) {
    const x = rand() * 2048,
      y = 180 + rand() * 245,
      w = 65 + rand() * 180;
    poly(
      "#ffffff5c",
      [x, y],
      [x + w * 0.35, y - 9],
      [x + w * 0.57, y - 9],
      [x + w * 0.73, y - 22],
      [x + w, y],
    );
  }
  for (let layer = 0; layer < 2; layer++) {
    for (let x = -100; x < 2300; x += 130 + rand() * 115) {
      const y = 301 + rand() * 103 + layer * 49 - 62 * Math.cos(x * 0.011);
      const a = [x, y],
        b = [x + 285, 667],
        d = [x - 310, 667];
      poly(r.shade, d, a, b);
      poly(r.rock, a, b, [x + 35, 620], [x - 18, y + 96]);
      poly(
        r.snow,
        d,
        a,
        [x + 40, y + 54],
        [x + 10, y + 44],
        [x + 36, y + 108],
        [x - 25, y + 65],
        [x - 53, y + 126],
        [x - 55, y + 95],
        [x - 119, y + 175],
      );
      poly(
        r.shade,
        a,
        [x + 128, y + 153],
        [x + 69, y + 106],
        [x + 40, y + 108],
        [x + 10, y + 44],
      );
      for (let j = 0; j < 6; j++) {
        const u = x + rand() * 90 + 20,
          v = y + (u - x) * 1.6 + rand() * 45;
        poly(r.shade, [u, v], [u + 65, v + 88], [u + 20, v + 45]);
      }
    }
    const haze = c.createLinearGradient(0, 315, 0, 631);
    haze.addColorStop(0, r.fog + "00");
    haze.addColorStop(1, r.fog);
    c.fillStyle = haze;
    c.fillRect(0, 0, 2048, 700);
  }
  c.fillStyle = r.fog;
  c.fillRect(0, 631, 2048, 569);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 14, 10),
  cone = new T.ConeGeometry(1, 1, 7),
  rock = new T.DodecahedronGeometry(1, 0),
  pole = new T.CylinderGeometry(1, 1, 1, 8);
const mats = new Map();
function material(color) {
  if (!mats.has(color))
    mats.set(
      color,
      new T.MeshStandardMaterial({ color, roughness: 0.86, flatShading: true }),
    );
  return mats.get(color);
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function part(parent, shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  const obj = new T.Mesh(shape, material(color));
  obj.position.set(x, y, z);
  obj.scale.set(w, h, d);
  obj.rotation.set(rx, ry, rz);
  parent.add(obj);
  return obj;
}
function link(parent, color, a, b, r) {
  const v = new T.Vector3(...a),
    end = new T.Vector3(...b),
    mid = v.clone().lerp(end, 0.5);
  const obj = part(
    parent,
    pole,
    color,
    ...mid.toArray(),
    r,
    v.distanceTo(end),
    r,
  );
  obj.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    end.sub(v).normalize(),
  );
  return obj;
}
function skier(scene) {
  const root = group(scene),
    body = group(root, 0, 0.12),
    head = group(body, 0, 1.42, -0.29);
  const scarf = group(body, 0.09, 1.23, 0.02);
  for (const side of [-1, 1]) {
    const leg = group(body, side * 0.19);
    leg.rotation.z = side * 0.09;
    part(root, cube, navy, side * 0.19, 0.052, 0, 0.143, 0.072, 2.1);
    part(root, cube, red, side * 0.19, 0.094, 0.04, 0.122, 0.022, 1.96);
    part(root, cube, gold, side * 0.19, 0.14, -1.07, 0.145, 0.07, 0.29, 0.48);
    part(root, cube, navy, side * 0.19, 0.18, 0, 0.19, 0.24, 0.41);
    part(root, cube, gold, side * 0.19, 0.28, 0.05, 0.195, 0.08, 0.23);
    link(leg, navy, [0, 0.15, 0.035], [0, 0.49, -0.23], 0.113);
    link(leg, navy, [0, 0.47, -0.23], [0, 0.75, 0.115], 0.144);
    part(leg, ball, navy, 0, 0.46, -0.22, 0.13, 0.14, 0.13);
    const arm = group(body, side * 0.28, 1.07, -0.12);
    link(arm, red, [0, 0, 0], [side * 0.21, -0.26, 0.17], 0.12);
    link(
      arm,
      white,
      [side * 0.2, -0.25, 0.17],
      [side * 0.24, -0.31, 0.1],
      0.116,
    );
    link(
      arm,
      red,
      [side * 0.24, -0.31, 0.1],
      [side * 0.31, -0.42, -0.16],
      0.105,
    );
    part(arm, ball, navy, side * 0.31, -0.42, -0.16, 0.11, 0.14, 0.11);
    link(
      arm,
      navy,
      [side * 0.305, -0.33, -0.28],
      [side * 0.45, -0.985, 1.08],
      0.018,
    );
    part(arm, pole, red, side * 0.445, -0.945, 1.0, 0.085, 0.025, 0.085, 0.65);
    part(head, ball, navy, side * 0.29, -0.06, 0, 0.075, 0.15, 0.11);
  }
  part(body, ball, red, 0, 0.909, 0.013, 0.392, 0.47, 0.3, -0.48);
  part(body, pole, navy, 0, 0.618, 0.14, 0.331, 0.077, 0.32, -0.22);
  part(body, ball, white, 0, 1.046, -0.043, 0.386, 0.088, 0.297, -0.3);
  part(body, ball, red, 0, 1.12, -0.1, 0.37, 0.19, 0.3, -0.4);
  part(body, ball, 0xf64b22, 0, 1.245, -0.145, 0.346, 0.13, 0.291);
  part(head, ball, navy, 0, 0, 0, 0.325, 0.31, 0.325);
  part(head, ball, gold, 0, 0.092, 0, 0.348, 0.299, 0.35);
  part(head, ball, white, 0, 0.105, 0, 0.077, 0.295, 0.355);
  part(head, ball, navy, 0, 0.016, 0, 0.354, 0.065, 0.36);
  part(head, ball, navy, 0, 0.004, -0.256, 0.326, 0.168, 0.132);
  part(head, ball, 0x24cdff, 0, 0.02, -0.286, 0.29, 0.122, 0.12);
  part(
    head,
    ball,
    white,
    -0.095,
    0.079,
    -0.385,
    0.081,
    0.017,
    0.017,
    0,
    0.07,
    -0.2,
  );
  for (let i = 0; i < 5; i++)
    part(
      scarf,
      cube,
      i === 3 ? white : red,
      0,
      0,
      i * 0.16,
      0.17,
      0.047,
      0.165,
    );
  return { root, body, head, scarf };
}

// Bake static primitives into one vertex-coloured buffer per stretch of piste.
function batch(scene) {
  const pos = [],
    norm = [],
    colors = [],
    m = new T.Matrix4(),
    normal = new T.Matrix3(),
    rot = new T.Quaternion(),
    vec = new T.Vector3();
  function add(shape, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const color = new T.Color(col);
    rot.setFromEuler(new T.Euler(rx, ry, rz));
    m.compose(vec.set(x, y, z), rot, new T.Vector3(w, h, d));
    normal.getNormalMatrix(m);
    const { position, normal: n } = shape.attributes;
    const ix = shape.index;
    for (let j = 0; j < (ix ? ix.count : position.count); j++) {
      const i = ix ? ix.getX(j) : j;
      vec.fromBufferAttribute(position, i).applyMatrix4(m);
      pos.push(vec.x, vec.y, vec.z);
      vec.fromBufferAttribute(n, i).applyNormalMatrix(normal);
      norm.push(vec.x, vec.y, vec.z);
      colors.push(color.r, color.g, color.b);
    }
  }
  function finish() {
    const geo = new T.BufferGeometry();
    for (const [name, arr] of [
      ["position", pos],
      ["normal", norm],
      ["color", colors],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
    const obj = new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    );
    scene.add(obj);
    return obj;
  }
  return { add, finish };
}
export function course(index) {
  const r = routes[index],
    gates = [],
    bumps = [],
    hazards = [],
    rand = random(167 + index);
  const finish = 42 + r.count * r.gap;
  let last = 0;
  for (let i = 0; i < r.count; i++) {
    const s = 32 + i * r.gap;
    const x =
      i === 0 ? 0 : (i % 2 === 0 ? 1 : -1) * r.swing * (0.42 + 0.58 * rand());
    gates.push({ s, x });
    if (i % 4 === 3) bumps.push({ s: s - r.gap * 0.48, x: (x + last) / 2 });
    else if (i >= 2) {
      const side = rand() < 0.5 ? 1 : -1;
      hazards.push({
        s: s - r.gap * 0.48,
        x: (x + last) / 2 + side * (index === 2 ? 3 : 4),
        tree: i % 2 === 0,
      });
      if (index > 0 && i % 3 === 0)
        hazards.push({
          s: s - r.gap * 0.55,
          x: (x + last) / 2 - side * 4,
          tree: false,
        });
    }
    last = x;
  }
  return { r, gates, bumps, hazards, finish, index };
}

function build(scene, route) {
  const { r, gates, bumps, hazards, finish, index } = route,
    rand = random(239 + index);
  const chunks = [];
  for (let start = -40; start < finish + 180; start += 80) {
    const { add, finish: bake } = batch(scene);
    const inside = (s) => s >= start && s < start + 80;
    const box = (...args) => add(cube, ...args);
    function pine(x, s, h) {
      box(0x513744, x, h * 0.21, -s, h * 0.074, h * 0.46, h * 0.074);
      for (let i = 0; i < 3; i++) {
        const size = h * (0.25 - i * 0.048),
          y = h * (0.36 + i * 0.2);
        add(cone, r.fir, x, y, -s, size, h * 0.45, size, 0, i);
        add(
          cone,
          r.snow,
          x,
          y + h * 0.054,
          -s,
          size * 0.884,
          h * 0.423,
          size * 0.89,
          0,
          i,
        );
      }
      box(r.shade, x + h * 0.34, 0.009, -s, h * 0.92, 0.012, h * 0.23, 0, 0.29);
    }
    function chalet(x, s) {
      const y = 2;
      box(0xb15b3d, x, y, -s, 7, 4, 5);
      for (const d of [-1, 1]) {
        box(0x763338, x + d * 1.95, 4.65, -s, 4.9, 0.45, 6.6, 0, 0, -d * 0.49);
        box(r.snow, x + d * 1.95, 4.94, -s, 4.96, 0.49, 6.75, 0, 0, -d * 0.49);
        box(0xffcb65, x + d * 2, 2.4, -s + 2.52, 1.18, 1.27, 0.05);
        box(0x663333, x + d * 3.52, 2, -s, 0.12, 3, 2.5);
        box(0xffb937, x + d * 3.59, 2.15, -s, 0.08, 1.2, 1.8);
      }
      box(0x622b21, x, 1.27, -s + 2.55, 1.4, 2.5, 0.1);
      box(0x683629, x + 1.6, 5.9, -s, 0.9, 2.8, 0.8);
    }
    box(r.snow, 0, -0.17, -start - 40, 160, 0.34, 80);
    for (let i = 0; i < 190; i++) {
      const x = rand() * 28 - 14,
        s = start + rand() * 80;
      box(
        i % 3 === 0 ? r.shade : white,
        x,
        0.005,
        -s,
        0.03 + rand() * 0.05,
        0.008,
        0.28 + rand() * 1.95,
      );
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const s = start + i * 8,
          x = side * (12.5 + rand() * 3);
        add(rock, r.snow, x, -0.32, -s, 2 + rand(), 0.66 + rand(), 4.9);
        if (i % 2 === 0) {
          box(0x336498, side * 11.7, 0.67, -s, 0.095, 1.34, 0.095);
          box(red, side * 11.7, 1.23, -s, 0.105, 0.35, 0.105);
        }
        if (i % 4 !== 1)
          box(0x66cbef, side * 11.4, 0.01, -s, 0.12, 0.014, 7.92);
      }
      for (let i = 0; i < 21; i++) {
        const s = start + rand() * 80,
          x = side * (14 + rand() ** 2 * 26);
        if (
          (Math.abs(s - 27) < 5 && side === 1) ||
          (Math.abs(s - 13) < 5 && side === -1)
        )
          continue;
        pine(x, s, 3 + rand() * 8);
      }
      for (let i = 0; i < 6; i++)
        add(
          rock,
          r.shade,
          side * (36 + rand() * 25),
          0,
          -start - rand() * 80,
          10 + rand() * 10,
          8 + rand() * 15,
          18,
          0,
          rand() * 3,
        );
      if (start >= 40 && rand() < 0.65) chalet(side * 16, start + 38);
    }
    if (inside(27)) {
      chalet(15, 27);
      chalet(-15, 13);
      pine(10.9, 14, 7);
      pine(-10.6, 22, 10);
    }
    // Lift cables and suspended red gondolas.
    if (start % 240 === -40 || start % 240 === 200) {
      for (let i = 0; i < 2; i++) {
        const s = start + 21 + i * 40,
          x = i === 0 ? -9 : 9;
        const slope = 0.45;
        box(navy, x, 10, -s, 0.088, 0.096, 45.1, 0, -Math.atan(slope));
        box(navy, x, 9, -s, 0.11, 2, 0.11);
        box(red, x, 7.51, -s, 2.48, 2.04, 2, 0, -0.42);
        box(navy, x, 7.72, -s, 2.55, 1.09, 2.05, 0, -0.42);
        box(r.snow, x, 8.58, -s, 2.63, 0.19, 2.14, 0, -0.42);
        const end = i === 0 ? -1 : 1;
        box(navy, 18 * end, 5, -s - end * 20, 0.32, 10, 0.32);
        box(navy, 18 * end, 10, -s - end * 20, 3, 0.36, 0.52);
      }
    }
    for (const hazard of hazards)
      if (inside(hazard.s)) {
        if (hazard.tree) pine(hazard.x, hazard.s, 3.8);
        else {
          add(rock, 0x35466a, hazard.x, 0.33, -hazard.s, 1.12, 1.1, 0.94);
          add(rock, r.snow, hazard.x, 0.85, -hazard.s, 0.95, 0.62, 0.83);
        }
      }
    for (const [i, { x, s }] of gates.entries())
      if (inside(s)) {
        if (i > 0) {
          const prev = gates[i - 1];
          for (let k = 1; k < 14; k++) {
            const t = k / 14;
            const xx = prev.x + (x - prev.x) * t;
            box(
              0x489ddf,
              xx,
              0.016,
              -prev.s - r.gap * t,
              0.24,
              0.009,
              0.24,
              0,
              0.785,
            );
          }
        }
        const col = i % 2 === 0 ? 0xff3827 : 0x1558df;
        for (const d of [-1, 1]) {
          const edge = x + d * r.width;
          box(navy, edge, 1.56, -s, 0.101, 3.12, 0.101);
          box(col, edge + d * 0.57, 2.18, -s, 1.23, 1.77, 0.12);
          for (const sign of [-1, 1])
            box(
              white,
              edge + d * 0.6,
              2.16 + sign * 0.17,
              -s + 0.076,
              0.69,
              0.19,
              0.05,
              0,
              0,
              d * sign * 0.54,
            );
          box(r.shade, edge + 0.73, 0.014, -s - 0.2, 1.68, 0.016, 0.18, 0, 0.3);
        }
        box(col, x, 0.013, -s, 2 * r.width, 0.015, 0.15);
        for (let k = -2; k <= 2; k++)
          box(0xffc42c, x + k * 0.54, 0.018, -s + 0.5, 0.35, 0.014, 0.45);
      }
    for (const { x, s } of bumps)
      if (inside(s)) {
        box(0xf48625, x, 0.42, -s + 2.5, 4.6, 0.37, 5.16, 0.22);
        for (let k = 0; k < 3; k++)
          for (let d of [-1, 1])
            box(
              gold,
              x + d * 0.85,
              0.35 + k * 0.32,
              -s + 3.9 - k * 1.42,
              2,
              0.11,
              0.44,
              0.22,
              d * 0.41,
            );
      }
    if (inside(finish)) {
      for (let d of [-1, 1]) box(red, d * 10, 3, -finish, 0.8, 6, 0.8);
      box(navy, 0, 5.5, -finish, 20, 1.65, 0.6);
      for (let k = 0; k < 25; k++)
        for (let j = 0; j < 2; j++)
          if ((j + k) % 2 === 0)
            box(
              white,
              -9.6 + k * 0.8,
              5.1 + j * 0.8,
              -finish + 0.33,
              0.8,
              0.8,
              0.05,
            );
      box(navy, 0, 0.021, -finish, 21, 0.02, 0.4);
    }
    chunks.push({ start, obj: bake() });
  }
  return chunks;
}
export function createWorld() {
  const renderer = new T.WebGLRenderer({
    canvas: document.querySelector("canvas"),
    antialias: true,
    alpha: false,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.1, 220);
  const light = new T.DirectionalLight(white, 1.96);
  light.position.set(-45, 67, 38);
  scene.add(light, new T.HemisphereLight(0xfffaff, 0x93afdf, 1.85));
  const rider = skier(scene);
  const ghost = skier(scene);
  const phantom = new T.MeshBasicMaterial({
    color: 0x00a9ee,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  ghost.root.traverse((o) => {
    if (o.isMesh) o.material = phantom;
  });
  const shadow = part(scene, pole, 0x8caadb, 0, 0.03, 0, 0.58, 0.02, 1.1);
  const spray = new T.InstancedMesh(
    rock,
    new T.MeshBasicMaterial({ color: white }),
    96,
  );
  spray.frustumCulled = false;
  scene.add(spray);
  const particles = Array.from({ length: 96 }, () => ({ age: 1 }));
  const temp = new T.Object3D();
  const trail = new T.InstancedMesh(
    cube,
    new T.MeshBasicMaterial({
      color: 0x84a8d6,
      transparent: true,
      opacity: 0.46,
    }),
    100,
  );
  trail.frustumCulled = false;
  scene.add(trail);
  let previous,
    mark = 0;
  let chunks = [],
    aspect,
    land,
    frameTime = 0;
  function resize() {
    aspect = innerWidth / innerHeight;
    land = aspect > 1 && innerHeight <= 620;
    camera.aspect = aspect;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        1.75,
        Math.sqrt(2100000 / (innerWidth * innerHeight)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
  }
  resize();
  window.addEventListener("resize", resize);
  function load(route) {
    for (const { obj } of chunks) {
      scene.remove(obj);
      obj.material.dispose();
      obj.geometry.dispose();
    }
    scene.background?.dispose();
    scene.background = sky(route.r);
    scene.fog = new T.Fog(route.r.fog, 23, 145);
    light.color.set(route.r.light);
    chunks = build(scene, route);
    particles.forEach((p) => (p.age = 1));
  }
  function pose(model, x, s, y, lean, spin, menu, time, hit) {
    const { root, body, head, scarf } = model;
    root.position.set(x, y, -s);
    root.rotation.set(
      y > 0 ? -0.12 : 0,
      menu ? PI - 0.46 : -lean * 0.41 + spin * 2 * PI,
      hit ? 0.4 * sin(time * 32) : 0,
    );
    body.rotation.z = menu ? -0.1 : -lean * 0.41;
    body.rotation.x = menu
      ? 0.06
      : -0.1 - 0.09 * Math.abs(lean) + 0.026 * sin(time * 6);
    head.rotation.y = menu ? 0.49 + 0.09 * sin(time * 1.6) : -0.25 * lean;
    scarf.rotation.set(
      0.13 * sin(time * 12),
      menu ? 1.26 : -0.4 + 0.22 * sin(time * 9),
      0.17,
    );
  }

  function draw(p, menu, dt, echo) {
    frameTime += dt;
    const { s, x, y, lean, spin } = p;
    const focus = menu ? 0 : s;
    for (const { start, obj } of chunks)
      obj.visible = start < focus + 150 && start + 80 > focus - 12;
    pose(rider, x, focus, y, lean, spin, menu, frameTime, p.hit > 0);
    ghost.root.visible = !!echo;
    if (echo) pose(ghost, ...echo, false, frameTime, false);
    shadow.position.set(x + 0.26, 0.028, -focus - 0.1);
    shadow.rotation.y = -lean * 0.43;
    shadow.scale.x = 0.59 + y * 0.12;
    const fov = menu ? 48 : Math.max(51, Math.min(67, 66 / aspect ** 0.3));
    camera.fov = fov;
    camera.updateProjectionMatrix();
    const close = menu
      ? land
        ? 5.5
        : innerHeight < 680
          ? 10
          : innerHeight < 795
            ? 8.75
            : 7.65
      : 5.55;
    const height = menu ? (land ? 1.86 : 2.05) : 3.55 + y * 0.43;
    camera.position.set(menu ? 0 : x * 0.91, height, -focus + close);
    camera.rotation.order = "YXZ";
    camera.rotation.set(
      menu ? (land ? -0.179 : -0.089) : -0.265,
      menu ? 0 : x * 0.008 - lean * 0.062,
      menu ? 0 : lean * 0.024,
    );
    const bg = scene.background,
      wide = Math.min(1, aspect * 0.586);
    bg.repeat.set(wide, 1);
    bg.offset.y = menu ? 0 : -0.136;
    bg.offset.x = (1 - wide) * (0.5 + camera.rotation.y * 0.39);
    if (menu || (previous && previous.s > s)) {
      previous = null;
      trail.count = 0;
      mark = 0;
    }
    if (!menu && (!previous || s - previous.s > 0.2)) {
      if (previous && y === 0 && previous.y === 0) {
        const dx = x - previous.x,
          ds = s - previous.s;
        for (const d of [-1, 1]) {
          temp.position.set(
            (x + previous.x) / 2 + d * 0.19,
            0.021,
            -(s + previous.s) / 2 + 0.77,
          );
          temp.scale.set(0.075, 0.008, Math.hypot(dx, ds) + 0.04);
          temp.rotation.y = -Math.atan2(dx, ds);
          temp.updateMatrix();
          trail.setMatrixAt(mark, temp.matrix);
          mark = (mark + 1) % 100;
          trail.count = Math.min(100, trail.count + 1);
        }
        trail.instanceMatrix.needsUpdate = true;
      }
      previous = { x, s, y };
    }
    let count = 0,
      sprayed = 0;
    for (const [i, puff] of particles.entries()) {
      puff.age += dt * 2.7;
      if (puff.age >= 1) {
        if (
          !dt ||
          menu ||
          p.speed < 1 ||
          y > 0.1 ||
          count >= dt * 140 * (1 + 4 * Math.abs(lean))
        )
          continue;
        puff.age = 0;
        count++;
        puff.x = x + (i % 2 ? 0.2 : -0.2);
        puff.s = s - 0.55;
        puff.v = (Math.random() - 0.5) * 2 - lean * 3;
        puff.h = 0.05 + Math.random() * (0.28 + Math.abs(lean) * 0.5);
      }
      const t = puff.age;
      temp.position.set(
        puff.x + puff.v * t,
        0.07 + 4 * t * (1 - t) * puff.h,
        -puff.s + t,
      );
      temp.scale.setScalar(0.097 * (1 - t));
      temp.updateMatrix();
      spray.setMatrixAt(sprayed++, temp.matrix);
    }
    spray.count = sprayed;
    spray.instanceMatrix.needsUpdate = true;
    spray.visible = !menu;
    renderer.render(scene, camera);
  }
  return { load, draw };
}
