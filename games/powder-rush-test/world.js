import * as T from "three";
import { GLTFLoader } from "../any-city/vendor/loaders/GLTFLoader.js";
import {
  clamp,
  centre,
  heading,
  height,
  ground,
  snowSurface,
} from "./piste.js";
import { buildVillage } from "./village.js";
const { sin, cos } = Math;
const amber = 0xffd69f;
function backdrop(ridge, fog) {
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ridge: { value: ridge },
      crop: { value: new T.Vector3() },
      haze: { value: fog },
    },
    vertexShader: `varying vec2 screen;
 void main(){screen=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 screen;
 uniform sampler2D ridge;
 uniform vec3 crop;
 uniform vec3 haze;
 void main(){
  vec2 uv=vec2(screen.x*crop.x+crop.y,1.-(1.-screen.y)*1.93+crop.z);
  vec3 c=texture2D(ridge,uv).rgb;
  float d=length((uv-vec2(.438,.49))*vec2(2.81,1.));
  c+=vec3(1.,.75,.48)*(.14*exp(-5.*d)+.95*exp(-24.*d));
  c=mix(c,haze,.92*(1.-smoothstep(.15,.55,uv.y)));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  plane.frustumCulled = false;
  plane.renderOrder = -10;
  return plane;
}
function powder(scene) {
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
  return (p, dt) => {
    let count = 0,
      emit = dt * (69 + Math.abs(p.lean) * 180 + p.impact * 230);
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
          (Math.random() - 0.5) * 1.54 - p.lean * 2,
          Math.random() * (0.65 + p.impact * 2.7 + Math.abs(p.lean) * 1.73),
          -0.58,
        );
      }
      a.p.addScaledVector(a.v, dt);
      a.v.y -= 6 * dt;
      if (a.p.y < height(-a.p.z, a.p.x - centre(-a.p.z))) continue;
      stamp.position.copy(a.p);
      stamp.scale.setScalar(0.018 * (1 - a.age));
      stamp.updateMatrix();
      snow.setMatrixAt(count++, stamp.matrix);
    }
    snow.count = count;
    snow.instanceMatrix.needsUpdate = true;
  };
}

export async function makeWorld(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.localClippingEnabled = true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(51, 1, 0.08, 232);
  const tex = new T.TextureLoader(),
    loader = new GLTFLoader();
  const [ridge, firs, atlas, house, skier] = await Promise.all([
    tex.loadAsync("../powder-rush/ridge0.webp"),
    tex.loadAsync("../powder-rush/fir.webp"),
    tex.loadAsync("lodge.webp"),
    loader.loadAsync("lodge.glb"),
    fetch("skier.glb").then((r) => r.arrayBuffer()),
  ]);
  for (const t of [ridge, firs, atlas]) t.colorSpace = T.SRGBColorSpace;
  scene.fog = new T.FogExp2(0xe4d6ce, 0.0112);
  const sky = backdrop(ridge, scene.fog.color);
  scene.add(sky);
  const surface = snowSurface();
  const village = buildVillage(
    scene,
    surface,
    house.scene.children[0].geometry,
    atlas,
    firs,
  );
  const sun = new T.DirectionalLight(amber, 4.0);
  const bounce = new T.DirectionalLight(0xffeed9, 0.55);
  bounce.position.set(1, 2, 1);
  const dome = new T.HemisphereLight(0xacc7ff, 0xdac6bc, 1.39);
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
  const spray = powder(scene);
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

    const tilt = menu ? 0.18 : lean;
    const load = menu
      ? 0.11
      : 0.13 * Math.abs(lean) +
        0.018 * sin(time * 6) +
        0.14 * p.impact +
        0.033 * p.y;
    const bearing = heading(s) + Math.atan2(p.v, p.speed) * 0.72;
    const at = ground(s, x);
    // Resolve pitch and roll along the actual ski axes, including banked turns.
    const elevation = (dx, ds) => height(s + ds, at.x + dx - centre(s + ds));
    const dx = sin(bearing),
      ds = cos(bearing);
    const grade = (elevation(dx, ds) - elevation(-dx, -ds)) * 0.5;
    const bank =
      elevation(0.5 * ds, -0.5 * dx) - elevation(-0.5 * ds, 0.5 * dx);
    root.position.copy(at);
    root.position.y += y + 0.009;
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
      bones["Shoulder" + suffix].rotation.set(
        0.08 + side * tilt * 0.29,
        0,
        tilt * 0.18 + side * 0.08,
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
    const back = menu ? 7.1 : 7.45 + 0.53 * speed;
    const aim = ground(s + 21, x * 0.42);
    const behind = centre(s - back) + x * 0.87;
    const rolling = height(s, 5.95);
    const base = height(s - back, 5.95) - rolling;
    const ramp = height(s, 0) - rolling + 0.067 * sin(s * 0.042) * 5.95 + 0.102;
    const cy = at.y + base + 2.35 + 0.66 * y - 0.38 * ramp;
    const desiredYaw = Math.atan2(behind - aim.x, 21 + back);
    const focus =
      Math.atan2(at.y + y + 0.64 - cy, back / Math.cos(desiredYaw)) + 0.12;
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
    const width = Math.min(0.91, aspect * 0.67);
    sky.material.uniforms.crop.value.set(
      width,
      clamp((1 - width) * 0.5 - viewYaw * 0.265, 0, 1 - width),
      clamp((pitch + 0.27) * 1.28, -0.16, 0.19),
    );
    renderer.render(scene, camera);
  }
  function reset() {
    surface.clear();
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
