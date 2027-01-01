import * as T from "three";
import { mergeGeometries } from "../any-city/vendor/utils/BufferGeometryUtils.js";
import {
  centre,
  night,
  forest,
  raceLine,
  corners,
  cornerAt,
  checkpoints,
  ground,
  height,
  finish,
  gates,
  lips,
  bigJump,
  gap,
  section,
  clamp,
} from "./piste.js?v=5";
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
// A Cycles-rendered twig fans out around a central leader. Brighten the
// exposed tips and vary the droop and colour independently at each level.
function firGeometry() {
  const parts = [];
  for (let ring = 0; ring < 19; ring++) {
    for (let i = 0; i < 6; i++) {
      const h = 0.14 + ring * 0.046 + rand() * 0.023;
      const yaw = ring * 2.39 + ((i + rand() * 0.53) * PI) / 3;
      const size = (1.03 - h) * (0.214 + rand() * 0.182);
      const part = new T.PlaneGeometry(size, size * 0.5, 2, 1);
      const light = 0.67 + rand() * 0.23 + 0.13 * sin(yaw) + 0.22 * h;
      const colors = [];
      for (let j = 0; j < 6; j++) {
        const c = light * (0.42 + 0.32 * (j % 3));
        colors.push(c * 1.04, c, c * 0.98);
      }
      part.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      part.translate(size * 0.405, -size * 0.121, 0);
      part.rotateZ(rand() * 0.29 - 0.146);
      part.rotateX((rand() - 0.5) * 0.8);
      part.rotateY(yaw);
      part.translate(0, h, 0);
      parts.push(part);
    }
  }
  const result = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return result;
}
// A pinned cloth strip uses the same deformation for the sun and the camera.
function pennant() {
  const cloth = new T.PlaneGeometry(0.91, 1.08, 14, 7);

  windFlag(cloth, 0);
  return cloth;
}
function windFlag(geometry, time) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    const wave = u * 9 - time * 3.1 + v * 1.7;
    pos.setXYZ(
      i,
      0.89 * u,
      (v - 0.5) * 1.02 + u * (0.038 * sin(wave) - 0.13 * u),
      u * (0.131 * sin(wave) + 0.038 * sin(2.4 * wave)) - 0.24 * u,
    );
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}
function raceFabric() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d");
  c.fillStyle = "white";
  c.fillRect(0, 0, 256, 256);
  c.fillStyle = "#101316";
  c.fillRect(9, 0, 3, 256);
  c.fillRect(0, 12, 256, 4);
  c.fillRect(0, 240, 256, 4);
  c.lineWidth = 28;
  c.strokeStyle = "#000";
  c.beginPath();
  c.moveTo(163, 61);
  c.lineTo(76, 128);
  c.lineTo(163, 195);
  c.stroke();
  const material = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.88,
    map: new T.CanvasTexture(canvas),
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `
 diffuseColor.rgb=mix(vec3(.94,.92,.89),vColor.rgb,diffuseColor.r);
 `,
      )
      .replace(
        "#include <opaque_fragment>",
        `
 outgoingLight+=diffuseColor.rgb*.28;
 #include <opaque_fragment>`,
      );
  };
  return material;
}
// A fractured ice face at the far lip, with blue strata and a snow cap.
// Each column meets the actual cross-section of the piste at the top.
function ravine(scene) {
  const group = new T.Group();
  scene.add(group);
  const landing = bigJump + gap;
  const geometry = new T.PlaneGeometry(1, 1, 144, 36);
  const pos = geometry.attributes.position;
  const colors = [];
  for (let j = 0; j <= 36; j++) {
    for (let i = 0; i <= 144; i++) {
      const x = i === 0 ? -38 : i === 144 ? 38 : (i - 72) * 0.138;
      const top = ground(landing, clamp(x, -9.6, 9.6));
      const fissure =
        0.45 * sin(x * 3.1) +
        0.26 * sin(x * 9.76) +
        0.19 * sin(i * 25 + j * 0.82);
      const depth = j ? 0.26 + (j - 1) * 1.62 : 0;
      const ridge = sin(x * 1.6 + j * 0.05) * 0.81 + fissure;
      pos.setXYZ(
        j * 145 + i,
        centre(landing) + x,
        top.y - depth,
        top.z + (j ? 0.3 + ridge - 0.014 * depth : 0),
      );
      const c = new T.Color(
        j === 0 ? 0xf9fcff : j < 2 ? 0xa9d3ef : j < 5 ? 0x429abd : 0x15426a,
      );
      c.multiplyScalar(
        (0.88 + 0.23 * fissure + 0.14 * sin(x + j * 1.9)) *
          Math.exp(-depth * 0.053),
      );
      colors.push(c.r, c.g, c.b);
    }
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const ice = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.36,
    }),
  );
  ice.receiveShadow = true;
  group.add(ice);
  const floor = new T.Mesh(
    new T.BoxGeometry(86, 1, 24),
    new T.MeshBasicMaterial({ color: 0x081d39 }),
  );
  floor.position.set(centre(bigJump + 8), height(landing) - 46, -bigJump - 8);
  group.add(floor);
  const { add, finish: commit } = batches(group);
  const shard = new T.ConeGeometry(1, 1, 6),
    blue = new T.MeshStandardMaterial({ roughness: 0.25, metalness: 0.16 });
  for (let i = 0; i < 78; i++) {
    const x = sin(i * 7.91) * 15;
    const h = 1.1 + 3.7 * (1 + sin(i * 45.4)) * 0.5;
    add(
      shard,
      blue,
      0xa0e4ff,
      centre(landing) + x,
      height(landing, clamp(x, -9, 9)) - h * 0.5 - 0.16,
      -landing + 0.48,
      0.24,
      h,
      0.28,
      Math.PI,
      sin(i),
      0.04 * sin(i * 32),
    );
  }
  commit();
  return group;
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
    sets.get(geometry).push({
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
export function buildVillage(
  scene,
  snow,
  { lodge, inn, chapel, bough },
  treeMap,
) {
  const cubes = new T.BoxGeometry(),
    bulbs = cubes.clone(),
    roof = new T.ConeGeometry(1, 1, 4),
    trunk = new T.CylinderGeometry(0.13, 1, 1, 7),
    round = new T.SphereGeometry(1, 10, 8),
    granite = new T.IcosahedronGeometry(1, 3);
  const verts = granite.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(verts, i);
    const { x, y, z } = v;
    const ridge =
      0.1 * sin(6 * x + 4 * y - z) * cos(8 * z + 2 * x) +
      0.054 * sin(y * 17 + z * 13) * cos(16 * x);
    verts.setXYZ(
      i,
      x * (1 + ridge) + 0.16 * y,
      y * (1 + ridge * 0.75),
      z * (1 + ridge),
    );
  }
  granite.computeVertexNormals();
  const standard = new T.MeshStandardMaterial({ roughness: 0.71 }),
    lamp = new T.MeshBasicMaterial({ color: 0xfff0ac });
  const fir = firGeometry(),
    plane = new T.PlaneGeometry(1, 1),
    needles = new T.MeshBasicMaterial({
      map: bough,
      alphaTest: 0.39,
      side: T.DoubleSide,
      vertexColors: true,
    });
  const cards = new T.MeshBasicMaterial({
    map: treeMap,
    side: T.DoubleSide,
    alphaTest: 0.38,
    color: 0xbbcadc,
  });
  // Cut foreground obstacles out of the chase view once the racer passes.
  // Leave the shadow pass intact and keep the piste visible down to the skis.
  const flag = pennant(),
    fabric = raceFabric();
  const tail = new T.Plane(new T.Vector3(0, 0, -1), 0);
  for (const m of [standard, cards, lamp, needles, fabric])
    m.clippingPlanes = [tail];
  if (night) {
    needles.color.setHex(0x566e99);
    cards.color.setHex(0x4c5c81);
    fabric.emissive.setHex(0x282938);
    lamp.color.multiplyScalar(2.5);
  }
  const glow = glowTexture(),
    halo = new T.SpriteMaterial({
      map: glow,
      transparent: true,
      color: 0xffb85b,
      opacity: night ? 0.89 : 0.72,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    });
  const billow = glowTexture();
  const hazeCanvas = billow.image,
    ctx = hazeCanvas.getContext("2d");
  const fog = ctx.getImageData(0, 0, 128, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const d = Math.hypot(x - 64, y - 64);
      const turbulence =
        0.76 +
        0.16 * sin(x * 0.31 + cos(y * 0.21) * 2.1) +
        0.09 * sin(y * 0.41 - x * 0.22 + cos(y * 0.3));
      fog.data[(y * 128 + x) * 4 + 3] =
        255 * Math.exp((-d * d) / 690) * turbulence;
    }
  ctx.putImageData(fog, 0, 0);
  const smoke = Array.from(
    { length: 6 },
    (_, i) =>
      new T.SpriteMaterial({
        map: billow,
        color: 0xfff2e7,
        transparent: true,
        opacity: 0.43 - i * 0.056,
        depthWrite: false,
      }),
  );
  const chunks = [];
  const iceCut = ravine(scene);
  const ice = 0xfcfdff,
    iron = 0x252737;
  const hazards = [];
  // The forest run threads pairs of firs that stand on the piste itself.
  if (forest)
    for (let s = 92; s < finish - 60; s += 30) {
      if (gates.some((g) => Math.abs(g.s - s) < 12)) continue;
      if (lips.some((l) => s > l - 26 && s < l + 62)) continue;
      if (cornerAt(s - 8) || cornerAt(s + 8)) continue;
      for (const d of [-1, 1]) {
        const x = raceLine(s) + d * 3.7;
        if (Math.abs(x) < 6.2) hazards.push({ s, x, tree: true });
      }
    }
  for (let i = 2; i < gates.length && !forest; i++) {
    const a = gates[i - 1],
      b = gates[i],
      s = a.s + 18;
    if (lips.some((l) => Math.abs(l - s) < 16) || cornerAt(s)) continue;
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
      // Leave the fences by the finish to the spectators.
      if (s > finish - 74 && s < finish + 26 && Math.abs(x) < 11.5) return;
      if (s > bigJump - 3 && s < bigJump + gap + 4) return;
      const foot = ground(s, clamp(x, -8.6, 8.6));
      foot.x = centre(s) + x;
      foot.y -= 0.49;
      add(
        trunk,
        standard,
        0x48322a,
        foot.x,
        foot.y + h * 0.49,
        foot.z,
        h * 0.016,
        h * 0.98,
        h * 0.016,
      );
      trees.push({ foot, h, yaw: rand() * 6.28 });
    }
    function boundary(side, wall) {
      // Connect the uprights in world space so the cap follows both the
      // direction and pitch of the course, including at a section boundary.
      function foot(s) {
        const p = ground(s, side * 7.33);
        p.y = height(s, side * 6.7);
        return p;
      }
      const wood = 0x66442d;
      for (let j = 0; j <= 12; j++) {
        if (first + j * 3 > bigJump && first + j * 3 < bigJump + gap + 3)
          continue;
        const s = first + j * 3,
          p = foot(s);
        if (!wall) {
          box(wood, p.x, p.y + 0.54, p.z, 0.155, 1.56, 0.155);
          box(ice, p.x, p.y + 1.36, p.z, 0.195, 0.093, 0.198);
        }
        if (!j) continue;
        const a = foot(s - 3),
          v = p.clone().sub(a);
        const mid = a.lerp(p, 0.5);
        const rail = (color, elev, w, h) =>
          box(
            color,
            mid.x,
            mid.y + elev,
            mid.z,
            w,
            h,
            v.length() + 0.045,
            Math.asin(v.y / v.length()),
            Math.atan2(-v.x, -v.z),
          );
        if (wall) {
          rail(0x564f4b, 0.08, 0.28, 1.12);
          rail(0x7d7772, 0.64, 0.34, 0.12);
          rail(ice, 0.77 + 0.018 * sin(s), 0.403, 0.2);
        } else {
          for (const y of [0.66, 1.14]) {
            rail(wood, y, 0.115, 0.118);
            rail(ice, y + 0.09, 0.15, 0.082);
          }
        }
      }
    }
    function lampPost(side, s) {
      if (s > bigJump && s < bigJump + gap) return;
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
      halos.push(sprite(halo, a, y + 3.66, z + 0.36, 6.8));
    }
    function church(x, s) {
      const yaw = -Math.atan((centre(s + 3) - centre(s - 3)) / 6);
      add(
        chapel.geo,
        chapel.material,
        0xffffff,
        x,
        height(s) + 0.32,
        -s,
        1,
        1,
        1,
        0,
        yaw,
      );
    }
    const block = (first + 36) / 36;
    for (const side of [-1, 1]) {
      const town = forest
        ? false
        : night
          ? side < 0
            ? [0, 1, 2, 5, 6, 9, 10, 14, 16, 17, 18, 19, 23, 24].includes(block)
            : [1, 2, 3, 7, 8, 11, 12, 16, 18, 20, 22, 23].includes(block)
          : side > 0
            ? [0, 1, 2, 3, 7, 8, 10, 13, 14, 15, 19, 20, 21, 22].includes(block)
            : [3, 4, 5, 9, 10, 11, 14, 17, 18, 19, 20, 22].includes(block);
      for (let j = 0; j < 3; j++) {
        const s = first + 6 + 12 * j,
          // Leave sight lines to flags on the outside of tight bends.
          byGate = gates.some((g) => Math.abs(g.s - s) < 11 && side * g.x > 2),
          yaw = Math.atan((centre(s - 3) - centre(s + 3)) / 6),
          x =
            centre(s) +
            side *
              (13.35 +
                (byGate ? 1.4 : 0) +
                6 * (1 / cos(yaw) - 1) +
                rand() * 1.25);
        if (s > bigJump - 10 && s < bigJump + gap + 13) continue;
        if (!forest && block % 7 === 2 && j === 2 && side === 1) {
          church(centre(s) + 13.4, s);
          continue;
        }
        // Keep the view through a sharp corner open.
        if (!town || cornerAt(s - 8) || cornerAt(s + 8)) continue;
        const model =
          (block * 5 + j + (side > 0 ? 1 : 0)) % 3 === 2 ? inn : lodge;
        const h = (model === inn ? 0.73 : 0.82) + 0.32 * rand(),
          wide = 0.88 + rand() * 0.13;
        const y = height(s, side * 7) - 0.36;
        add(
          model.geo,
          model.material,
          [0xe0d4c7, 0xdab49c, 0xa59da5][Math.floor(rand() * 3)],
          x,
          y,
          -s,
          wide,
          h,
          0.94,
          0,
          yaw,
        );
        if (rand() > 0.36)
          for (let k = 0; k < 6; k++) {
            const a =
              x + 1.91 * wide * cos(yaw) - 0.51 * sin(yaw) + 0.082 * k * k;
            puffs.push([
              sprite(
                smoke[k],
                a,
                y + h * (model === inn ? 12.33 : 11.74) + 0.58 * k,
                -s - 0.51 * cos(yaw) - 1.91 * wide * sin(yaw),
                2.3 + k * 1.14,
              ),
              a,
              k,
            ]);
          }
      }
      if (
        (side < 0 && [1, 2, 8, 14, 20].includes(block)) ||
        (side > 0 && [4, 6, 12, 17].includes(block))
      )
        boundary(side, block === 1 || block === 2 || block === 14);
      for (let k = 0; k < 2; k++)
        lampPost(side, first + (side > 0 ? 5 : 12) + 18 * k);
      for (let i = 0; i < (town ? 5 : forest ? 19 : 13); i++)
        tree(
          side *
            (town ? 18 + rand() * 8 : (forest ? 8 : 8.6) + rand() ** 2 * 11),
          first + rand() * 36,
          (forest ? 7 : 4) + rand() * 9,
        );
    }
    for (const { x, s, tree: isTree } of hazards)
      if (within(s)) {
        if (isTree) tree(x, s, forest ? 7.4 : 4.6);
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
    if (within(bigJump)) {
      for (const s of [bigJump, bigJump + gap]) {
        for (const d of [-1, 1]) {
          const p = ground(s, 7.26 * d);
          box(iron, p.x, p.y + 2.6, p.z, 0.23, 5.66, 0.25);
          for (let j = 0; j < 7; j++)
            box(
              j % 2 ? 0xff6512 : ice,
              p.x,
              p.y + 1.15 + j * 0.56,
              p.z,
              0.26,
              0.56,
              0.27,
            );
          add(bulbs, lamp, 0xffbc62, p.x, p.y + 5.52, p.z, 0.34, 0.33, 0.36);
          halos.push(sprite(halo, p.x, p.y + 5.57, p.z + 0.22, 3.8));
        }
      }
      for (let j = -13; j <= 13; j++) {
        const p = ground(bigJump, 0.49 * j);
        box(
          j % 2 ? 0xff6611 : iron,
          p.x,
          p.y - 0.06,
          p.z + 0.025,
          0.493,
          0.16,
          0.134,
        );
      }
    }
    for (const [i, g] of gates.entries())
      if (within(g.s)) {
        const color = i % 2 ? 0x104ea1 : 0xdd231c;
        for (const d of [-1, 1]) {
          const p = ground(g.s, g.x + d * g.width);
          const extension = g.extension;
          box(
            iron,
            p.x,
            p.y + 1.15 + extension / 2,
            p.z,
            0.069,
            2.53 + extension,
            0.069,
          );
          for (let j = 0; j < 4; j++)
            box(
              j % 2 ? ice : color,
              p.x,
              p.y + 0.36 + j * 0.22,
              p.z,
              0.076,
              0.22,
              0.076,
            );
          add(
            flag,
            fabric,
            color,
            p.x,
            p.y + 1.84 + extension,
            p.z,
            1,
            1,
            1,
            0,
            d < 0 ? PI : 0,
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
    // Red and white boards stand on the outside of each half of a corner.
    for (const c of corners)
      for (let j = 0; j < 8; j++) {
        const s = c.s - 3 + (j * (c.length + 2)) / 7;
        if (!within(s)) continue;
        const side = (j < 4 ? -1 : 1) * Math.sign(c.shift);
        const p = ground(s, side * 7.05),
          yaw = -Math.atan(centre(s + 0.5) - centre(s - 0.5));
        box(iron, p.x, p.y + 0.7, p.z - 0.1, 0.1, 1.7, 0.1, 0, yaw);
        for (let k = -2; k <= 2; k++)
          box(
            k % 2 ? ice : 0xe0221b,
            p.x + k * 0.34 * cos(yaw),
            p.y + 1.5,
            p.z - k * 0.34 * sin(yaw),
            0.345,
            0.85,
            0.09,
            0,
            yaw,
          );
      }
    for (const s of checkpoints)
      if (within(s))
        for (const d of [-1, 1]) {
          const p = ground(s, 7.1 * d);
          box(iron, p.x, p.y + 1.7, p.z, 0.16, 3.9, 0.16);
          add(bulbs, lamp, 0x9dffc4, p.x, p.y + 3.8, p.z, 0.5, 0.5, 0.5);
          halos.push(sprite(halo, p.x, p.y + 3.8, p.z + 0.3, 4.4));
        }
    // Spectators crowd the fences on the way to the line.
    for (const side of [-1, 1])
      for (let j = 0; j < 46; j++) {
        const s = finish - 66 + j * 1.9 + rand();
        const lane = 7.75 + (j % 2) * 0.8 + rand() * 0.3,
          size = 0.9 + rand() * 0.2,
          tint = [0xd8352a, 0x2a62b8, 0xe9b52f, 0x2f8f63, 0xe8e4da, 0x7a3f8f][
            Math.floor(rand() * 6)
          ],
          cheer = rand() < 0.55;
        if (!within(s)) continue;
        const p = ground(s, side * lane);
        const y = p.y - 0.12;
        box(iron, p.x, y + 0.4 * size, p.z, 0.3, 0.85 * size, 0.22);
        add(
          round,
          standard,
          tint,
          p.x,
          y + 1.12 * size,
          p.z,
          0.27,
          0.42 * size,
          0.2,
        );
        add(
          round,
          standard,
          0xd9a583,
          p.x,
          y + 1.66 * size,
          p.z,
          0.125,
          0.15,
          0.13,
        );
        add(
          round,
          standard,
          tint,
          p.x,
          y + 1.76 * size,
          p.z,
          0.14,
          0.11,
          0.145,
        );
        for (const d of [-1, 1])
          box(
            tint,
            p.x + d * 0.3,
            y + (cheer ? 1.66 : 1.1) * size,
            p.z + 0.03,
            0.1,
            0.62 * size,
            0.11,
            0,
            0,
            (cheer ? -1 : 1) * d * 0.3,
          );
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
    // The full-tree bake fills the canopy behind the individual near boughs.
    const branches = new T.InstancedMesh(fir, needles, trees.length);
    const distant = new T.InstancedMesh(plane, cards, trees.length * 2);
    const m = new T.Object3D();
    trees.forEach(({ foot, h, yaw }, i) => {
      m.position.copy(foot);
      m.rotation.y = yaw;
      const crown = 0.78 + 0.39 * (0.5 + 0.5 * sin(yaw * 4.64));
      m.scale.set(h * crown, h, h * crown);
      m.updateMatrix();
      branches.setMatrixAt(i, m.matrix);
      const tint = 0.69 + 0.31 * (0.5 + 0.5 * sin(yaw * 2.345));
      branches.setColorAt(i, new T.Color(tint, tint, tint));
      m.position.y += h * 0.46;
      m.scale.set(h * 0.676 * crown, h * 1.065, 1);
      for (let k = 0; k < 2; k++) {
        m.rotation.y = yaw + (k * PI) / 2;
        m.updateMatrix();
        distant.setMatrixAt(2 * i + k, m.matrix);
      }
    });
    branches.castShadow = true;
    parent.add(branches, distant);
    chunks.push({ parent, first, branches, distant, puffs, halos, close, far });
  }
  return {
    hazards,
    update(s, time, quality) {
      iceCut.visible = s > bigJump - 140 && s < bigJump + gap + 14;
      tail.constant = 2.1 - s;
      windFlag(flag, time);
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
          puff.visible = first - s < 70 && -puff.position.z > s - 4;
          if (puff.visible)
            puff.position.x = base + 0.23 * sin(time * 1.2 - 0.84 * k);
        }
        for (const h of halos)
          h.visible = -h.position.z - s < 75 && -h.position.z > s - 2;
      }
    },
  };
}
