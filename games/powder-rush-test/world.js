import * as T from "three";
import { GLTFLoader } from "../any-city/vendor/loaders/GLTFLoader.js";
import {
  clamp,
  centre,
  heading,
  height,
  ground,
  snowSurface,
} from "./piste.js?v=2";
import { buildVillage } from "./village.js?v=2";
import { makeLens } from "./lens.js";
const { sin, cos } = Math;
const amber = 0xffd098;
function backdrop(ridge, fog, cloud) {
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ridge: { value: ridge },
      cloud: { value: cloud },
      crop: { value: new T.Vector3() },
      haze: { value: fog },
    },
    vertexShader: `varying vec2 screen;
 void main(){screen=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 screen;
 uniform sampler2D ridge,cloud;
 uniform vec3 crop;
 uniform vec3 haze;
 void main(){
  vec2 uv=vec2(screen.x*crop.x+crop.y,1.-(1.-screen.y)*1.93+crop.z);
  vec3 c=texture2D(ridge,uv).rgb;
  float d=length((uv-vec2(.438,.49))*vec2(2.81,1.));
  c+=vec3(1.,.75,.48)*(.14*exp(-5.*d)+.95*exp(-24.*d));
  float air=smoothstep(.55,.89,uv.y);
  vec2 q=uv*vec2(.87,1.68);
  float veil=texture2D(cloud,q).b+.52*texture2D(cloud,q*2.52).b;
  c=mix(c,c*vec3(.63,.77,1.14),air);
  c+=vec3(.29,.215,.194)*air*smoothstep(.79,1.16,veil);
  c=mix(c,haze,.83*(1.-smoothstep(.11,.5,uv.y)));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  plane.frustumCulled = false;
  plane.renderOrder = -10;
  return plane;
}
function powder(scene, cord) {
  // Fine suspension widens behind each ski. The denser ice chips still
  // follow their own ballistic paths and disappear on contact with snow.
  const wake = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { field: { value: cord } },
      vertexShader: `varying vec2 t;
  varying float weight;
  void main(){
  t=uv;
  vec4 origin=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
  weight=instanceMatrix[2].z;
  origin.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
  gl_Position=projectionMatrix*origin;
  }`,
      fragmentShader: `uniform sampler2D field;
  varying vec2 t;
  varying float weight;
  void main(){
  float mask=1.-smoothstep(.06,.5,length(t-.5));
  float mist=texture2D(field,t*.112).b;
  gl_FragColor=vec4(.89,.926,1.,mask*mist*weight);
  #include <colorspace_fragment>
  }`,
    }),
    44,
  );
  wake.frustumCulled = false;
  scene.add(wake);
  const trail = Array.from({ length: 44 }, () => ({
    age: 1,
    p: new T.Vector3(),
    v: new T.Vector3(),
  }));
  let next = 0,
    carry = 0;
  const snow = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({
      color: 0xffffff,
      opacity: 0.63,
      transparent: true,
      depthWrite: false,
    }),
    132,
  );
  snow.frustumCulled = false;
  const list = Array.from({ length: 132 }, () => ({
    age: 1,
    p: new T.Vector3(),
    v: new T.Vector3(),
  }));
  const stamp = new T.Object3D();
  scene.add(snow);
  const update = (p, dt) => {
    if (!dt) {
      snow.count = wake.count = 0;
      return;
    }
    const carve = Math.abs(p.lean);
    carry += dt * 35;
    while (carry >= 1) {
      carry--;
      if (p.y > 0.04 || !dt) continue;
      for (const side of [-1, 1]) {
        const a = trail[next++ % trail.length];
        a.age = 0;
        a.power = 0.12 + 0.48 * carve + 0.47 * p.impact;
        a.p.copy(
          ground(p.s - 1.09, p.x + side * 0.17 - (1.03 * p.v) / p.speed),
        );
        a.p.y += 0.05;
        a.v.set(
          side * (0.36 + Math.random() * 0.42) - p.lean * 2.12,
          a.power * (0.63 + Math.random()),
          -0.58,
        );
      }
    }
    let plumes = 0;
    for (const a of trail) {
      a.age += dt * 2.48;
      if (a.age >= 1) continue;
      a.p.addScaledVector(a.v, dt);
      stamp.position.copy(a.p);
      const width = 0.19 + a.age * (0.69 + 0.66 * a.power);
      stamp.scale.set(width, width * 0.63, (1 - a.age) * a.power);
      stamp.updateMatrix();
      wake.setMatrixAt(plumes++, stamp.matrix);
    }
    wake.count = plumes;
    wake.instanceMatrix.needsUpdate = true;
    let count = 0,
      emit = dt * (69 + Math.abs(p.lean) * 280 + p.impact * 230);
    for (const a of list) {
      a.age += dt * 3.1;
      if (a.age >= 1) {
        if (emit <= 0 || p.y > 0.03) continue;
        emit--;
        const side = Math.random() < 0.5 ? 1 : -1;
        a.age = 0;
        const x = p.x + side * 0.17 - (0.7 * p.v) / p.speed;
        a.p.copy(ground(p.s - 0.92, x));
        a.v.set(
          (Math.random() - 0.5) * 1.54 - p.lean * 2.45,
          Math.random() * (0.65 + p.impact * 2.7 + Math.abs(p.lean) * 1.73),
          -0.58,
        );
      }
      a.p.addScaledVector(a.v, dt);
      a.v.y -= 6 * dt;
      if (a.p.y < height(-a.p.z, a.p.x - centre(-a.p.z))) continue;
      stamp.position.copy(a.p);
      stamp.scale.setScalar(0.011 * (1 - a.age));
      stamp.updateMatrix();
      snow.setMatrixAt(count++, stamp.matrix);
    }
    snow.count = count;
    snow.instanceMatrix.needsUpdate = true;
  };
  update.reset = () => {
    carry = 0;
    for (const a of [...list, ...trail]) a.age = 1;
  };
  return update;
}

export async function makeWorld(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.localClippingEnabled = true;
  const lens = makeLens(renderer);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(51, 1, 0.08, 232);
  const tex = new T.TextureLoader(),
    loader = new GLTFLoader();
  async function building(name) {
    const [model, map] = await Promise.all([
      loader.loadAsync(name + ".glb"),
      tex.loadAsync(name + ".webp"),
    ]);
    map.colorSpace = T.SRGBColorSpace;
    map.flipY = false;
    map.anisotropy = 4;
    return {
      geo: model.scene.children[0].geometry,
      material: new T.MeshBasicMaterial({ map }),
    };
  }
  const [ridge, firs, lodge, inn, chapel, bough, cord, skier] =
    await Promise.all([
      tex.loadAsync("../powder-rush/ridge0.webp"),
      tex.loadAsync("../powder-rush/fir.webp"),
      building("lodge"),
      building("inn"),
      building("chapel"),
      tex.loadAsync("bough.webp"),
      tex.loadAsync("cord.webp"),
      fetch("skier.glb?v=2").then((r) => r.arrayBuffer()),
    ]);
  for (const t of [ridge, firs, bough]) t.colorSpace = T.SRGBColorSpace;
  scene.fog = new T.FogExp2(0xd3c6c6, 0.0093);
  const sky = backdrop(ridge, scene.fog.color, cord);
  scene.add(sky);
  const surface = snowSurface(cord);
  const village = buildVillage(
    scene,
    surface,
    { lodge, inn, chapel, bough },
    firs,
  );
  const sun = new T.DirectionalLight(amber, 4.95);
  const bounce = new T.DirectionalLight(0xffd9cf, 0.39);
  bounce.position.set(1, 2, 1);
  const dome = new T.HemisphereLight(0x9abafe, 0xe7d1cd, 1.53);
  scene.add(sun, sun.target, dome, bounce);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 17,
    bottom: -17,
    near: 0.1,
    far: 149,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.021;
  sun.shadow.bias = -0.00022;
  const [racer, echo] = await Promise.all([
    loader.parseAsync(skier, ""),
    loader.parseAsync(skier, ""),
  ]);
  const skierRoot = racer.scene;
  const ghost = echo.scene,
    echoJoints = {};
  const blue = new T.MeshBasicMaterial({
    color: 0x1385cf,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
  });
  ghost.traverse((o) => {
    if (o.isMesh) o.material = blue;
    if (o.isBone) echoJoints[o.name] = o;
  });
  scene.add(ghost);
  scene.add(skierRoot);
  // Use a filtered sky reflection on the visor and suit hardware.
  const env = ridge.clone();
  env.mapping = T.EquirectangularReflectionMapping;
  env.needsUpdate = true;
  const joints = {};
  skierRoot.traverse((o) => {
    if (o.isBone) joints[o.name] = o;
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
      o.material.envMap = env;
      o.material.envMapIntensity = o.material.name === "Amber" ? 1.5 : 0.34;
    }
  });
  const spray = powder(scene, cord);
  let aspect,
    quality = 1,
    automatic = true,
    slow = 0,
    seconds = 0,
    frames = 0;
  function resize() {
    aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [1, 1.45, 2][quality],
        Math.sqrt(
          [690000, 1320000, 2450000][quality] / (innerWidth * innerHeight),
        ),
      ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    camera.updateProjectionMatrix();
  }
  function detail(v) {
    automatic = v === "auto";
    quality = automatic ? (innerWidth > 900 ? 2 : 1) : Number(v);
    const dim = [512, 1024, 2048][quality];
    if (dim !== sun.shadow.mapSize.x) {
      sun.shadow.mapSize.set(dim, dim);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    seconds = frames = slow = 0;
    resize();
  }
  detail("auto");
  window.addEventListener("resize", resize);
  let pitch = 0,
    yaw = 0,
    roll = 0,
    time = 0;
  const tip = new T.Vector3();
  const riderEuler = new T.Euler(0, 0, 0, "YXZ");
  function pose(p, menu, root, bones) {
    const { x, s, y, lean } = p;

    const tilt = menu ? 0.32 : lean;
    const load = menu
      ? 0.11
      : 0.087 +
        0.061 * clamp((p.speed - 8) / 9, 0, 1) +
        0.085 * Math.abs(lean) +
        0.018 * sin(time * 6) +
        0.14 * p.impact +
        0.033 * p.y;
    const course = heading(s);
    const bearing = Math.atan(
      Math.tan(course) + (p.v / (p.speed * Math.cos(course))) * 0.83,
    );
    const at = ground(s, x);
    // Resolve pitch and roll along the actual ski axes, including banked turns.
    const elevation = (dx, ds) => height(s + ds, at.x + dx - centre(s + ds));
    const dx = sin(bearing),
      ds = cos(bearing);
    const grade = (elevation(dx, ds) - elevation(-dx, -ds)) * 0.5;
    const bank =
      elevation(0.5 * ds, -0.5 * dx) - elevation(-0.5 * ds, 0.5 * dx);
    root.position.copy(at);
    root.position.y += y + 0.011 + 0.014 * Math.abs(tilt);
    riderEuler.set(
      Math.atan(grade) * (1 - clamp(y, 0, 1)) - 0.06 * clamp(y, 0, 1),
      -bearing,
      Math.atan(bank) * (1 - clamp(y, 0, 1)),
    );
    root.rotation.copy(riderEuler);
    // The Blender rig pivots at the ankles, knees, waist, neck and both elbows.
    bones.Shins.rotation.set(-load * 0.68, 0, -tilt * 0.46);
    bones.Thighs.rotation.set(load * 1.63, 0, tilt * 0.15);
    bones.Spine.rotation.set(-load * 1.49, -tilt * 0.14, tilt * 0.12);
    bones.Head.rotation.set(load * 0.88, -tilt * 0.25, tilt * 0.17);
    for (const side of [-1, 1]) {
      const suffix = side < 0 ? "L" : "R";
      // Roll onto the ski edges and bring the inside knee forward. Compensate
      // at the ankle so that both knees stay connected to the hips.
      const inside = Math.max(0, side * tilt);
      const ski = bones["Ski" + suffix],
        shin = bones["Shin" + suffix];
      ski.position.z = -0.109 * inside + 0.034 * Math.max(0, -side * tilt);
      ski.rotation.z = -tilt * 0.28;
      shin.rotation.set(-load * 0.68 + 0.21 * inside, 0, -tilt * 0.18);
      bones["Shoulder" + suffix].rotation.set(
        0.12 + side * tilt * 0.29,
        0,
        tilt * 0.12 + side * (0.025 + 0.09 * Math.abs(tilt)),
      );
      bones["Elbow" + suffix].rotation.set(
        0.04 + load * 0.52,
        tilt * 0.1,
        side * load * 0.28,
      );
      // Aim the pole basket just above the local surface, independently of the elbow.
      const wrist = bones["Wrist" + suffix];
      wrist.rotation.x = 0;
      for (let i = 0; i < 2; i++) {
        tip.set(side * 0.202, -0.568, 1.173);
        wrist.localToWorld(tip);
        const gap = tip.y - height(-tip.z, tip.x - centre(-tip.z)) - 0.085 - y;
        wrist.rotation.x += clamp(gap * 0.8, -0.4, 0.4);
      }
    }
  }
  function render(p, menu, dt, other) {
    time += dt;
    if (automatic && !menu && dt > 0) {
      frames++;
      seconds += dt;
      if (seconds > 2) {
        const fps = frames / seconds;
        slow = fps < 29 ? slow + 1 : 0;
        if (slow >= 1 && quality > 0) {
          const target = quality - 1;
          detail(String(target));
          automatic = true;
        }
        frames = seconds = 0;
      }
    }
    const { x, y, s, lean } = p;
    village.update(s, time, quality);
    const at = ground(s, x);
    surface.progress.value = s;
    surface.contact.value.set(x, y, Math.atan2(p.v, p.speed));
    if (!menu && dt) surface.carve(s, x, y, lean);
    pose(p, menu, skierRoot, joints);
    ghost.visible = !!other;
    if (other) pose(other, false, ghost, echoJoints);
    spray(p, menu ? 0 : dt);
    sun.target.position.set(at.x, at.y - 2, at.z - 9);
    sun.position.copy(sun.target.position).add(new T.Vector3(-18, 10, -55));
    const speed = clamp((p.speed - 8) / 17, 0, 1);
    const back = menu ? 7.42 : 7.75 + 0.58 * speed;
    const aim = ground(s + 21, x * 0.42);
    const behind = centre(s - back) + x * 0.87;
    const rolling = height(s, 5.95);
    const base = height(s - back, 5.95) - rolling;
    const ramp = height(s, 0) - rolling + 0.067 * sin(s * 0.042) * 5.95 + 0.102;
    const cy = at.y + base + 2.14 + 0.66 * y - 0.38 * ramp;
    const desiredYaw = Math.atan2(behind - aim.x, 21 + back);
    const focus =
      Math.atan2(at.y + y + 0.64 - cy, back / Math.cos(desiredYaw)) + 0.123;
    const desiredPitch =
      focus * 0.68 +
      0.32 * Math.atan2(aim.y - cy, (21 + back) / Math.cos(desiredYaw));
    const follow = menu || time < 0.02 ? 1 : 1 - Math.exp(-dt * 7);
    yaw += (desiredYaw - yaw) * follow;
    pitch += (desiredPitch - pitch) * follow;
    roll += ((p.motion ? -lean * 0.043 : 0) - roll) * follow;
    const vibration =
      menu || !p.motion
        ? 0
        : 0.008 * speed * sin(s * 2.1) + 0.058 * p.impact * sin(time * 22);
    // Keep the racer in frame even when the fall line turns away from the camera.
    const lateral = clamp(
      (behind - at.x - Math.tan(yaw) * back) * 0.42,
      -0.49,
      0.49,
    );
    const cx =
      centre(s - back) +
      clamp(
        at.x + Math.tan(yaw) * back + lateral - centre(s - back),
        -6.42,
        6.42,
      );
    const viewYaw = Math.atan2(cx - at.x - lateral, back);
    camera.position.set(cx, cy + vibration, back - s);
    camera.rotation.order = "YXZ";
    camera.rotation.set(pitch, viewYaw, roll);
    camera.fov = (aspect > 1 ? 45 : 50) + speed * 3.1;
    camera.updateProjectionMatrix();
    const width = Math.min(0.91, aspect * 0.585);
    sky.material.uniforms.crop.value.set(
      width,
      clamp((1 - width) * 0.5 - viewYaw * 0.265, 0, 1 - width),
      clamp((pitch + 0.27) * 1.28, -0.16, 0.19),
    );
    lens(scene, camera, quality, menu || !p.motion ? 0 : 0.002 + speed * 0.009);
  }
  function reset() {
    surface.clear();
    spray.reset();
    pitch = -0.27;
    yaw = 0;
    roll = 0;
    time = 0;
  }
  function project(gate) {
    const v = ground(gate.s, gate.x);
    v.y += 1.34;
    return v.project(camera);
  }
  return {
    hazards: village.hazards,
    detail,
    reset,
    render,
    project,
    get quality() {
      return quality;
    },
  };
}
