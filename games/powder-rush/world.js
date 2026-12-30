import { village, winterMaterial, firCard, firMaterial } from "./winter.js";
import { GLTFLoader } from "../any-city/vendor/loaders/GLTFLoader.js";
import * as T from "../first-drop/vendor/three.module.js";
export const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
const { sin, PI } = Math;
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
    fog: "#f4e3df",
    light: "#ffcb98",
  },
  {
    name: "Ember Ridge",
    level: "Red · Sport",
    count: 22,
    gap: 40,
    width: 3.4,
    swing: 6.5,
    fog: "#ffd4c2",
    light: "#ffdfc5",
  },
  {
    name: "Polar Peak",
    level: "Black · Expert",
    count: 28,
    gap: 36,
    width: 2.9,
    swing: 7.8,
    fog: "#759fe6",
    light: "#aed7ff",
  },
];
const red = 0xb72923,
  navy = 0x162136,
  gold = 0xd3c5a4,
  white = 0xfffaff;
const panoramas = new Map();
function sky(index) {
  if (!panoramas.has(index)) {
    const tex = new T.TextureLoader().load("./ridge" + index + ".webp");
    tex.colorSpace = T.SRGBColorSpace;
    panoramas.set(index, tex);
  }
  return panoramas.get(index);
}
// Match the last rows of the Cycles panorama to the haze on the 3D course.
function horizon() {
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ridge: { value: null },
      crop: { value: new T.Vector2() },
      haze: { value: new T.Color() },
      sun: { value: 1 },
    },
    vertexShader: `varying vec2 screen;
 void main(){screen=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 screen;
 uniform sampler2D ridge;
 uniform vec2 crop;
 uniform vec3 haze;
 uniform float sun;
 void main(){
  vec2 uv=vec2(screen.x*crop.x+crop.y,1.-(1.-screen.y)*1.98);
  vec3 c=texture2D(ridge,uv).rgb;
  float d=length((uv-vec2(.438,.49))*vec2(2.81,1.));
  c+=vec3(1.,.75,.48)*sun*(.14*exp(-5.*d)+.7*exp(-25.*d));
  c=mix(c,haze,.83*(1.-smoothstep(.18,.50,uv.y)));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  plane.frustumCulled = false;
  plane.renderOrder = -10;
  return plane;
}
const cube = new T.BoxGeometry(),
  cone = new T.ConeGeometry(1, 1, 7),
  rock = new T.SphereGeometry(1, 12, 8),
  pole = new T.CylinderGeometry(1, 1, 1, 8);
// Shared, irregular granite silhouette with a rounded snow cap.
const granite = new T.SphereGeometry(1, 22, 14);
const points = granite.attributes.position;
for (let i = 0; i < points.count; i++) {
  const x = points.getX(i),
    y = points.getY(i),
    z = points.getZ(i);
  const scale =
    0.96 +
    0.11 * sin(5 * x + 3 * y) * sin(4 * z - 3 * y) +
    0.046 * sin(19 * x - 12 * y + 6 * z);
  points.setXYZ(i, x * scale + 0.14 * y, y * scale, z * scale);
}
granite.computeVertexNormals();
// Keep only transforms and colours per instance. Meshes share geometry across stretches.
const laneScale = 0.81;
const finishMaterial = winterMaterial();
function batch(scene) {
  const root = new T.Group(),
    parts = new Map(),
    dummy = new T.Object3D();
  scene.add(root);
  function add(shape, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!parts.has(shape)) parts.set(shape, []);
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.updateMatrix();
    parts.get(shape).push([dummy.matrix.clone(), new T.Color(col)]);
  }
  function finish() {
    for (const [shape, items] of parts) {
      const mesh = new T.InstancedMesh(
        shape,
        shape === firCard ? firMaterial : finishMaterial,
        items.length,
      );
      items.forEach(([matrix, col], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, col);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    return root;
  }
  return { add, finish, root };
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
    const { add, finish: bake, root } = batch(scene);
    root.scale.x = laneScale;
    const inside = (s) => s >= start && s < start + 80;
    const box = (...args) => add(cube, ...args);
    const { pine, smokePuffs } = village({
      start,
      add,
      box,
      rand,
      cone,
      pole,
      rock,
      root,
      index,
    });
    for (const hazard of hazards)
      if (inside(hazard.s)) {
        if (hazard.tree) pine(hazard.x, hazard.s, 3.8);
        else {
          add(granite, 0x5c5760, hazard.x, 0.33, -hazard.s, 1.12, 1.1, 0.94);
          add(
            granite,
            0xfafcff,
            hazard.x + 0.05,
            0.89,
            -hazard.s,
            0.95,
            0.58,
            0.87,
          );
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
        const col = i % 2 === 0 ? 0xdf2d1f : 0x194eb0;
        for (const d of [-1, 1]) {
          const edge = x + d * r.width;
          box(navy, edge, 1.31, -s, 0.068, 2.62, 0.068);
          box(col, edge + d * 0.47, 1.96, -s, 0.97, 1.31, 0.12);
          for (const sign of [-1, 1])
            box(
              white,
              edge + d * 0.47,
              1.96 + sign * 0.133,
              -s + 0.076,
              0.54,
              0.19,
              0.05,
              0,
              0,
              d * sign * 0.54,
            );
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
    chunks.push({ start, obj: bake(), smokePuffs });
  }
  return chunks;
}
export async function createWorld() {
  const renderer = new T.WebGLRenderer({
    canvas: document.querySelector("canvas"),
    antialias: true,
    alpha: false,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.1, 220);
  const background = horizon();
  scene.add(background);
  const light = new T.DirectionalLight(0xffdbac, 5.2);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, {
    left: -23,
    right: 23,
    top: 19,
    bottom: -19,
    near: 1,
    far: 126,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.02;
  light.shadow.bias = -0.00022;
  const dome = new T.HemisphereLight(0xb8ccff, 0xd3bbca, 1.55);
  const bounce = new T.DirectionalLight(0xffe6d5, 0.72);
  bounce.position.set(6, 4, 2);
  scene.add(light, light.target, dome, bounce);

  const rider = (await new GLTFLoader().loadAsync("./racer.glb")).scene;
  scene.add(rider);
  rider.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
      if (o.material.name === "Amber") {
        o.material.emissive.set(0xdc6114);
        o.material.emissiveIntensity = 0.33;
      }
    }
  });
  const ghost = rider.clone();
  scene.add(ghost);
  // Flex at the ankles and knees while the ski edges stay on the piste.
  for (const racer of [rider, ghost]) {
    racer.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const attribute = mesh.geometry.attributes.position;
      mesh.geometry = mesh.geometry.clone();
      mesh.userData.rest = attribute;
      mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
    });
  }
  const phantom = new T.MeshBasicMaterial({
    color: 0x00a9ee,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  ghost.traverse((o) => {
    if (o.isMesh) {
      o.material = phantom;
      o.castShadow = false;
    }
  });

  const spray = new T.InstancedMesh(
    new T.OctahedronGeometry(0.78),
    new T.MeshBasicMaterial({
      color: white,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
    96,
  );
  spray.frustumCulled = false;
  scene.add(spray);
  const particles = Array.from({ length: 96 }, () => ({ age: 1 }));
  const temp = new T.Object3D();
  const trail = new T.InstancedMesh(
    cube,
    new T.MeshBasicMaterial({
      color: 0x51699c,
      transparent: true,
      opacity: 0.28,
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
      obj.traverse((child) => {
        if (child.isInstancedMesh) child.dispose();
      });
    }

    const u = background.material.uniforms;
    u.ridge.value = sky(route.index);
    u.haze.value.set(route.r.fog);
    u.sun.value = [1, 0.72, 0.035][route.index];
    scene.fog = new T.FogExp2(route.r.fog, 0.0105);
    light.intensity = [5.65, 5.1, 2.1][route.index];
    dome.intensity = [1.47, 1.23, 0.81][route.index];
    bounce.intensity = [0.58, 0.41, 0.13][route.index];
    light.color.set(route.r.light);
    chunks = build(scene, route);
    particles.forEach((p) => (p.age = 1));
  }
  function pose(model, x, s, y, lean, spin, menu, time, hit) {
    model.position.set(x, y + 0.012 + Math.abs(lean) * 0.02, -s);
    const bend = menu ? 0.34 : lean;
    const tuck = menu
      ? 0
      : 0.036 +
        0.018 * sin(time * 5) +
        0.095 * Math.abs(bend) +
        0.056 * Math.min(y, 1);
    model.traverse((o) => {
      if (!o.isMesh) return;
      const source = o.userData.rest.array,
        dest = o.geometry.attributes.position;
      for (let i = 0; i < source.length; i += 3) {
        const height = source[i + 1];
        if (height < 0.21) continue;
        const weight = clamp((height - 0.21) / 0.62, 0, 1);
        dest.array[i] = source[i] + bend * weight * (height - 0.17) * 0.28;
        dest.array[i + 1] = height - tuck * weight;
        dest.array[i + 2] = source[i + 2] - tuck * Math.sin(weight * PI) * 0.5;
      }
      dest.needsUpdate = true;
    });
    model.rotation.order = "YXZ";
    model.rotation.set(
      y > 0 ? -0.14 : 0.008 * sin(time * 5),
      menu ? PI - 0.52 : -lean * 0.41 + spin * 2 * PI,
      hit ? 0.26 * sin(time * 32) : menu ? -0.025 : -lean * 0.13,
    );
  }
  function draw(p, menu, dt, echo) {
    frameTime += dt;
    const { s, y, lean, spin } = p;
    const x = p.x * laneScale;
    const focus = menu ? 0 : s;
    for (const { start, obj, smokePuffs } of chunks) {
      obj.visible = start < focus + 130 && start + 80 > focus - 12;
      if (obj.visible)
        for (const [puff, base, k] of smokePuffs)
          puff.position.x = base + 0.17 * sin(frameTime * 1.6 - k * 0.6);
    }
    light.target.position.set(x, 0, -focus - 12);
    light.position.set(x - 24, 17, -focus - 66);

    pose(rider, x, focus, y, lean, spin, menu, frameTime, p.hit > 0);
    ghost.visible = !!echo;
    if (echo)
      pose(
        ghost,
        echo[0] * laneScale,
        ...echo.slice(1),
        false,
        frameTime,
        false,
      );
    const fov = menu ? 48 : Math.max(46, Math.min(52, 52 / aspect ** 0.3));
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
      : 7.72;
    const height = menu ? (land ? 1.86 : 2.05) : 2.48 + y * 0.56;
    camera.position.set(menu ? 0 : x * 0.91, height, -focus + close);
    camera.rotation.order = "YXZ";
    camera.rotation.set(
      menu ? (land ? -0.179 : -0.089) : -0.075,
      menu ? 0 : x * 0.008 - lean * 0.062,
      menu ? 0 : lean * 0.024,
    );
    const wide = Math.min(1, aspect * 0.661);
    background.material.uniforms.crop.value.set(
      wide,
      (1 - wide) * (0.5 - camera.rotation.y * 0.39),
    );
    if (menu || (previous && previous.s > s)) {
      particles.forEach((p) => (p.age = 1));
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
            (x + previous.x) / 2 + d * 0.158,
            0.021,
            -(s + previous.s) / 2 + 0.77,
          );
          temp.scale.set(0.061, 0.008, Math.hypot(dx, ds) + 0.04);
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
      puff.age += dt * 3.45;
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
        puff.x = x - lean * 0.37 + (i % 2 ? 0.16 : -0.16);
        puff.s = s - 0.85 - Math.random() * 0.25;
        puff.v = (Math.random() - 0.5) * 0.7 - lean * 1.65;
        puff.h = 0.03 + Math.random() * (0.16 + Math.abs(lean) * 0.42);
      }
      const t = puff.age;
      temp.position.set(
        puff.x + puff.v * t,
        0.07 + 4 * t * (1 - t) * puff.h,
        -puff.s + t,
      );
      temp.scale.setScalar((0.009 + 0.014 * Math.abs(lean)) * (1 - t));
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
