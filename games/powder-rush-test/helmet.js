import * as T from "three";

import {
  ground,
  height,
  heading,
  centre,
  clamp,
  banking,
  elevation,
  night,
} from "./piste.js?v=5";

// Build a higher-detail pair of skis for close focus. Each cross-section
// has a shaped sidecut, a steel edge, camber and a curled shovel.
function board() {
  const finish = document.createElement("canvas");
  finish.width = 128;
  finish.height = 1536;
  const c = finish.getContext("2d");
  c.fillStyle = "#132238";
  c.fillRect(0, 0, 128, 1536);
  c.fillStyle = "#e53e21";
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(128, 0);
  c.lineTo(128, 403);
  c.lineTo(0, 655);
  c.fill();
  c.fillStyle = "#fff1d2";
  c.beginPath();
  c.moveTo(0, 658);
  c.lineTo(128, 406);
  c.lineTo(128, 437);
  c.lineTo(0, 689);
  c.fill();
  c.save();
  c.translate(82, 1100);
  c.rotate(-Math.PI / 2);
  c.font = "bold 48px sans-serif";
  c.fillText(night ? "COL BLEU" : "VAL D’AUBE", 0, 0);
  c.restore();
  c.fillStyle = "#ffe7ad";
  c.fillRect(60, 144, 8, 262);
  for (let i = 0; i < 1500; i++) {
    c.fillStyle = i % 2 ? "#ffffff0d" : "#00000012";
    c.fillRect(
      Math.random() * 128,
      Math.random() * 1536,
      1,
      1 + Math.random() * 36,
    );
  }
  const map = new T.CanvasTexture(finish);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const pos = [],
    uv = [],
    faces = [];
  const rows = [
    [-0.62, 0.056, 0.03],
    [0, 0.049, 0.043],
    [0.46, 0.05, 0.024],
    [0.84, 0.064, 0.017],
    [1.02, 0.067, 0.039],
    [1.1, 0.06, 0.085],
    [1.16, 0.037, 0.14],
    [1.174, 0.018, 0.153],
    [1.177, 0.002, 0.156],
  ];
  for (const [i, [z, w, y]] of rows.entries()) {
    for (const d of [-1, 1]) {
      pos.push(d * w, y, -z);
      uv.push((d + 1) / 2, z / 1.18);
    }
    const j = i * 2;
    if (i) faces.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const ski = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ map, roughness: 0.27, side: T.DoubleSide }),
  );
  ski.receiveShadow = true;
  const edge = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: 0xb8c1cc,
      roughness: 0.25,
      metalness: 0.3,
      side: T.DoubleSide,
    }),
  );
  edge.position.y = -0.007;
  edge.scale.x = 1.09;
  ski.add(edge);
  const binding = new T.Mesh(
    new T.BoxGeometry(0.115, 0.083, 0.32),
    new T.MeshStandardMaterial({ color: 0x22232c }),
  );
  binding.position.set(0, 0.082, 0.01);
  ski.add(binding);
  // Rings describe the boot shell, ratchet bands, cuff and suit in ski space.
  const shell = new T.BufferGeometry(),
    vertices = [],
    colors = [],
    triangles = [];
  const sides = 16;
  function panel(tint, rings) {
    const color = new T.Color(tint);
    for (const [row, [h, z, w, d]] of rings.entries()) {
      const start = vertices.length / 3;
      for (let j = 0; j < sides; j++) {
        const a = (j * 2 * Math.PI) / sides;
        vertices.push(w * Math.cos(a), h, z + d * Math.sin(a));
        colors.push(color.r, color.g, color.b);
        const i = start + j,
          k = start + ((j + 1) % sides);
        if (row) triangles.push(i - sides, i, k, k, k - sides, i - sides);
      }
    }
  }
  panel(0x161b29, [
    [0.096, -0.029, 0.073, 0.18],
    [0.128, -0.029, 0.075, 0.18],
  ]);
  panel(0xf6f6f0, [
    [0.124, -0.031, 0.076, 0.175],
    [0.165, -0.025, 0.078, 0.164],
    [0.195, -0.01, 0.076, 0.136],
    [0.237, 0.015, 0.072, 0.098],
    [0.36, 0.002, 0.083, 0.096],
    [0.397, -0.006, 0.087, 0.095],
  ]);
  panel(0xd22416, [
    [0.181, -0.017, 0.079, 0.157],
    [0.197, -0.009, 0.078, 0.14],
  ]);
  panel(0x232839, [
    [0.215, 0.003, 0.078, 0.12],
    [0.233, 0.012, 0.077, 0.11],
  ]);
  panel(0xc7291c, [
    [0.29, 0.009, 0.085, 0.103],
    [0.32, 0.006, 0.087, 0.104],
  ]);
  panel(0x161721, [
    [0.357, 0.002, 0.09, 0.102],
    [0.393, -0.005, 0.091, 0.102],
    [0.414, -0.005, 0.086, 0.099],
  ]);
  panel(0x252a44, [
    [0.405, -0.006, 0.085, 0.096],
    [0.52, 0.109, 0.092, 0.102],
    [0.58, 0.26, 0.105, 0.114],
  ]);
  shell.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  shell.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  shell.setIndex(triangles);
  shell.computeVertexNormals();
  ski.add(
    new T.Mesh(
      shell,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.36,
        side: T.DoubleSide,
      }),
    ),
  );
  return ski;
}

export function helmetView(scene, camera, hand, env) {
  const ski = board();
  ski.material.envMap = env;
  ski.material.envMapIntensity = 0.49;
  hand.material.envMap = env;
  hand.material.envMapIntensity = 0.18;
  // Continue the sleeves behind the cuff so an arm lifted in a deep
  // carve never ends in mid-air at the edge of a wide field of view.
  const sleeve = new T.Mesh(
    new T.CylinderGeometry(0.065, 0.098, 0.44, 18),
    new T.MeshStandardMaterial({ color: 0x202c49, roughness: 0.71 }),
  );
  sleeve.rotation.x = -1.05;
  sleeve.position.set(0.039, -0.237, 0.335);
  hand.add(sleeve);
  const pair = [-1, 1].map((side, i) => {
    const foot = i ? ski : ski.clone(),
      grip = i ? hand : hand.clone();
    scene.add(foot);
    camera.add(grip);
    grip.scale.x = side;
    return { side, foot, grip };
  });
  scene.add(camera);
  let yaw = 0,
    pitch = 0,
    roll = 0,
    wasActive = false;
  return function (active, p, dt, time, speed) {
    for (const { foot, grip } of pair) foot.visible = grip.visible = active;
    if (!active) {
      wasActive = false;
      return;
    }
    const { s, x, y, lean, impact, slip = 0 } = p;
    const aspect = camera.aspect,
      wide = aspect > 1;
    const at = ground(s, x);
    const inertia = wasActive ? 1 - Math.exp(-dt * 12) : 1;
    wasActive = true;
    const local = heading(s);
    const toward = ground(s + 16, x * 0.74);
    const bearing = Math.atan2(toward.x - at.x, 16);
    const steering = Math.atan2(p.v, Math.max(14, p.speed));
    const intent = 0.49 * local + 0.51 * bearing + 0.36 * steering;
    yaw += (intent - yaw) * inertia;
    const downhill = Math.atan2(
      elevation(s + 8) - elevation(s - 1),
      9 / Math.cos(local),
    );
    const aim = Math.atan2(toward.y - at.y - y * 0.84, 16 / Math.cos(bearing));
    const target = 0.39 * downhill + 0.61 * aim - (wide ? 0.183 : 0.119);
    pitch += (target - pitch) * inertia;
    const bank = p.motion ? lean * 0.189 + slip * 0.078 + banking(s) * 0.44 : 0;
    roll += (bank - roll) * inertia;
    const lift = p.motion
      ? 0.008 * Math.sin(s * 1.74) * speed - 0.083 * impact
      : 0;
    const stance =
      (wide ? 1.14 : 1.29) -
      0.072 * speed -
      0.061 * Math.abs(lean) -
      0.102 * (p.tuck || 0);
    const setback = 0.18 + 0.94 * downhill;
    camera.position.set(
      at.x - setback * Math.sin(yaw) + 0.087 * lean,
      at.y + y + stance + lift,
      at.z + setback * Math.cos(yaw),
    );
    camera.rotation.set(pitch, -yaw, roll, "YXZ");
    camera.fov =
      (wide ? 66 : 82) + (p.motion ? speed * 10 + (p.tuck || 0) * 2.5 : 6);
    const span = Math.tan((camera.fov * Math.PI) / 360);
    for (const { side, foot, grip } of pair) {
      const inside = Math.max(0, lean * side);
      const turn = local + steering * 0.62 + slip * 0.32;
      const advance = 0.095 * inside - 0.022 * Math.abs(lean);
      const separation = 0.152 + 0.022 * inside + 0.034 * p.brake;
      const bx =
        at.x + side * separation * Math.cos(turn) + advance * Math.sin(turn);
      const bs =
        s - side * separation * Math.sin(turn) + advance * Math.cos(turn);
      const floor = height(bs, bx - centre(bs));
      const tipS = bs + Math.cos(turn);
      const tipHeight = height(tipS, bx + Math.sin(turn) - centre(tipS));
      const air = clamp(y * 1.3, 0, 1);
      foot.position.set(bx, floor + y + 0.019 + 0.021 * Math.abs(lean), -bs);
      foot.rotation.set(
        (1 - air) * Math.atan(tipHeight - floor) +
          air * ((p.airPitch ?? -0.32) + 0.048 * side),
        -turn + side * p.brake * 0.22,
        -lean * 0.43,
        "YXZ",
      );
      const reach = 0.695 + 0.055 * side * lean;
      const bob = p.motion ? 0.009 * Math.sin(time * 5.7 + side) : 0;
      grip.position.set(
        side * reach * span * Math.min(0.99, aspect * 0.84) + 0.049 * lean,
        reach *
          span *
          (-0.62 + 0.09 * side * lean + 0.095 * impact + 0.086 * air) +
          bob,
        -reach,
      );
      grip.rotation.set(
        0.78 + 0.14 * side * lean,
        -side * 0.18,
        0.36 * side - 0.22 * lean,
      );
    }
  };
}
