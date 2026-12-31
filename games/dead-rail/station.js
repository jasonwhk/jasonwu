import * as T from "../first-drop/vendor/three.module.js";
const TAU = Math.PI * 2;
// World-space route shared by the scenery, camera and hit projections.
const bends = [1.36, 0.18, 1.94, 1.08, 1.8, 2.1, 1.75];
function axis(level, s) {
  const bend = bends[level];
  return (
    bend * (Math.sin(s * 0.16 + level) + 0.34 * Math.sin(s * 0.29 - level))
  );
}
const deck = new T.PlaneGeometry(1, 1, 1, 128);
const palette = [
  0x154756, 0x183a56, 0x095050, 0x592f62, 0x123832, 0x652114, 0x501619,
];
const soft = [
  0xe6fffb, 0xffdb94, 0x45ffcf, 0xff68ba, 0xb3ff66, 0xffad29, 0xff6548,
];
function texture(w, h, paint) {
  const e = document.createElement("canvas");
  e.width = w;
  e.height = h;
  paint(e.getContext("2d"));
  const tex = new T.CanvasTexture(e);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const surfaces = new Map();
function material(name, build) {
  if (!surfaces.has(name))
    surfaces.set(
      name,
      new T.MeshBasicMaterial({ map: build(), side: T.DoubleSide }),
    );
  return surfaces.get(name);
}
const boxGeo = new T.BoxGeometry(),
  quad = new T.PlaneGeometry(),
  solid = new T.MeshBasicMaterial();
const blade = new T.MeshBasicMaterial({ color: 0x1d1521 });
const metal = 0x203545,
  black = 0x080f19,
  steel = 0x41616e,
  red = 0xff291c,
  yellow = 0xffbe40;
function sign(message, warning = false) {
  return material(message, () =>
    texture(768, 148, (g) => {
      g.fillStyle = "#061320";
      g.fillRect(0, 0, 768, 148);
      g.strokeStyle = "#89b1b8";
      g.lineWidth = 4;
      g.strokeRect(4, 4, 760, 140);
      g.fillStyle = warning ? "#fa3b29" : "#ffb631";
      g.fillRect(15, 14, 122, 120);
      g.font = "900 72px Arial";
      g.fillStyle = "#0a111c";
      g.textAlign = "center";
      g.fillText(warning ? "!" : "13", 76, 99);
      g.fillStyle = "#fff5cd";
      g.font = "62px Signs, sans-serif";
      g.textAlign = "left";
      g.fillText(message, 165, 99, 558);
    }),
  );
}
function poster(n) {
  return material("poster" + n, () =>
    texture(300, 440, (g) => {
      g.fillStyle = ["#c54332", "#e6af56", "#3a9297"][n];
      g.fillRect(0, 0, 300, 440);
      g.fillStyle = "#f9deb5";
      g.beginPath();
      g.arc(150, 198, 120, 0, TAU);
      g.fill();
      g.fillStyle = "#152636";
      for (let i = 0; i < 19; i++) {
        const y = 178 + 72 * Math.cos(i * 14);
        g.fillRect(16 * i, y, 15, 350 - y);
      }
      g.font = "bold 54px Signs";
      g.fillText(["MISSING", "EVACUATE", "MIDNIGHT"][n], 15, 61, 271);
      g.fillStyle = "#ffecc2";
      g.font = "27px Signs";
      g.fillText(
        ["LAST SEEN  02:06", "FRONT EXIT ONLY", "BLACKWATER CITY"][n],
        23,
        327,
        244,
      );
      g.fillStyle = "#1b2835";
      for (let i = 0; i < 6; i++)
        g.fillRect(15, 364 + 9 * i, 245 - (i % 2) * 47, 4);
    }),
  );
}
function sideWall(rail) {
  return material(rail ? "car" : "tiles", () =>
    texture(768, 512, (g) => {
      const r = (a, b, w, h, c) => {
        g.fillStyle = c;
        g.fillRect(a, b, w, h);
      };
      r(0, 0, 768, 512, "#0e1925");
      if (rail) {
        r(2, 0, 764, 512, "#354554");
        r(4, 3, 762, 39, "#97b1af");
        r(0, 303, 768, 59, "#ae2b25");
        r(0, 368, 768, 9, "#db8762");
        for (const i of [25, 523, 279]) {
          const door = i === 279;
          if (door) {
            r(i - 18, 38, 254, 459, "#192737");
            r(i - 13, 42, 244, 450, "#51616a");
            r(i - 13, 301, 244, 60, "#942821");
          }
          r(i, 72, 218, 191, "#101829");
          r(i + 8, 78, 202, 176, "#071323");
          r(i + 12, 82, 192, 50, "#285466");
          r(i + 15, 85, 184, 6, "#82cbd2");
          for (let j = 0; j < 4; j++) r(i + 17 + j * 50, 88, 3, 157, "#19404b");
          for (let j = 0; j < 4; j++)
            r(i + 18 + j * 48, 216, 34, 10, "#3f5362");
          if (door) r(i + 105, 40, 9, 455, "#121c27");
        }
        for (let i = 0; i < 5; i++) r(0, 396 + i * 15, 768, 5, "#182935");
      } else {
        for (let y = 0; y < 16; y++)
          for (let x = 0; x < 12; x++) {
            const c = 48 + Math.floor(Math.random() * 9);
            r(
              x * 64,
              y * 32,
              62,
              30,
              y === 5
                ? "#b55233"
                : y > 10
                  ? "#223747"
                  : "rgb(" + c + "," + (c + 32) + "," + (c + 42) + ")",
            );
            r(x * 64, y * 32, 62, 2, "#90a9ac33");
          }
        r(0, 139, 768, 7, "#c7ae70");
        r(0, 346, 768, 9, "#13222d");
      }
      for (let i = 0; i < 12000; i++)
        r(
          Math.random() * 768,
          Math.random() * 512,
          Math.random() * 3,
          Math.random() * 7,
          "#03081b18",
        );
      for (let i = 0; i < 75; i++)
        r(
          Math.random() * 768,
          0,
          Math.random() * 15,
          Math.random() * 412,
          "#070d1d1b",
        );
      const grad = g.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, "#000814cc");
      grad.addColorStop(0.24, "#0f253000");
      grad.addColorStop(1, "#060915cf");
      r(0, 0, 768, 512, grad);
    }),
  );
}
const floor = new T.ShaderMaterial({
  uniforms: { stop: { value: 0 }, time: { value: 0 }, bend: { value: 0 } },
  vertexShader: `varying vec3 worldPos;uniform float bend,stop;
 void main(){vec4 p=modelMatrix*vec4(position,1.);worldPos=p.xyz;
 p.x+=bend*(sin(-p.z*.16+stop)+.34*sin(-p.z*.29-stop));
 gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `varying vec3 worldPos;uniform float stop,time;
 float hash(vec2 x){return fract(sin(dot(mod(x,1234.),vec2(12.9898,78.233)))*43758.54);}
 void main(){
 vec2 uv=worldPos.xz;
 float gap=stop==1.?1.82:3.18;
 vec2 f=abs(fract(uv*vec2(1.7,1.25))-.5);
 float g=hash(floor(uv*vec2(26.,141.)));
 float wet=hash(floor(uv*vec2(5.,54.)));
 float a=abs(uv.x)+.33*(g-.5);
 float lamp=.6+.4*cos(uv.y*1.57);
 float strip=1.-smoothstep(.0,.03,abs(abs(uv.x)-gap+.57)-.045);
 vec3 c=mix(vec3(.08,.14,.18),vec3(.11,.18,.22),hash(floor(uv*vec2(1.7,1.25))));
 if(max(f.x,f.y)>.49)c*=.34;
 c+=vec3(.52,.3,.04)*strip;
 c+=vec3(.04,.16,.17)*lamp;
 if(stop<2.)c+=vec3(.28,.53,.57)*pow(max(0.,1.-abs(a-.78)*.78),3.)*(g+wet)*(.18+.6*lamp);
 c+=vec3(.81,.075,.02)*pow(max(0.,1.-abs(a-gap*.81)*.65),3.)*(g+wet)*(.29+.45*lamp);
 if(stop>=5.)c+=vec3(.58,.095,.03)*exp(-a*1.3)*(g+wet);
 if(stop==2.){
 float wave=sin(uv.y*13.+3.*sin(uv.x*6.+time*2.)+time*3.);
 c=c*.52+vec3(.02,.32,.28)*(.45+.5*wave+g)*(.5+lamp);
 }
 if(stop==3.)c=c*.66+vec3(.32,.08,.28)*lamp*wet;
 if(stop==4.)c=c*.57+vec3(.1,.45,.12)*wet*lamp;
 if(stop==5.)c+=vec3(.87,.15,.01)*max(0.,a-1.6)*(.33+wet+sin(time*2.+uv.y)*.14);
 c*=.93+g*.13;
 float d=distance(cameraPosition,worldPos);
 gl_FragColor=vec4(mix(c,stop>=5.?vec3(.32,.08,.08):vec3(.09,.26,.31),smoothstep(8.,30.,d)),1.);
 }`,
});
const flare = texture(128, 128, (g) => {
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.08, "#ffffffaa");
  grad.addColorStop(0.3, "#ffffff38");
  grad.addColorStop(1, "#ffffff00");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
});
export function createStation(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  const camera = new T.PerspectiveCamera(60, 1, 0.05, 47);
  let scene, stage, fan, batches, lamps, w, h, focal;
  const dummy = new T.Object3D();
  function place(
    geometry,
    material,
    x,
    y,
    s,
    width,
    height,
    depth,
    angle = 0,
    tilt = 0,
    color = 0xffffff,
  ) {
    const id = geometry.uuid + material.uuid;
    if (!batches.has(id))
      batches.set(id, { geometry, material, instances: [] });
    dummy.position.set(x + axis(stage, s), y, -s);
    dummy.rotation.set(0, angle, tilt);
    dummy.scale.set(width, height, depth);
    dummy.updateMatrix();
    // Shear the long walls to meet at the bends. A wall panel spans its
    // local width along the track, a rail spans its local depth.
    const span = Math.abs(angle) > 1 ? width : depth;
    if (span > 0.2 && span < 20) {
      const a = axis(stage, s - span / 2),
        b = axis(stage, s + span / 2);
      const m = dummy.matrix.elements;
      m[12] = x + (a + b) / 2;
      if (Math.abs(angle) > 1) m[0] += (b - a) * Math.sin(angle);
      else m[8] -= b - a;
    }
    batches.get(id).instances.push([dummy.matrix.clone(), new T.Color(color)]);
  }
  function box(x, y, s, w, h, d, color, tilt) {
    place(boxGeo, solid, x, y, s, w, h, d, 0, tilt, color);
  }
  function panel(m, x, y, s, w, h, ang = 0) {
    place(quad, m, x, y, s, w, h, 1, ang);
  }
  function glow(x, y, s, w, h, color) {
    const obj = new T.Sprite(
      new T.SpriteMaterial({
        map: flare,
        color,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: 0.67,
      }),
    );
    obj.position.set(x + axis(stage, s), y, -s);
    obj.scale.set(w, h, 1);
    lamps.push(obj);
    scene.add(obj);
  }
  function build(level) {
    if (scene) {
      for (const obj of scene.children) {
        if (obj.isInstancedMesh) obj.dispose();
        if (obj.isSprite) obj.material.dispose();
      }
    }
    stage = level;
    scene = new T.Scene();
    batches = new Map();
    lamps = [];
    fan = null;
    const train = stage === 1,
      tunnel = stage === 6,
      water = stage === 2,
      bridge = stage === 3,
      vault = stage === 4,
      forge = stage === 5;
    const fog = palette[level];
    scene.background = new T.Color(fog);
    scene.fog = new T.FogExp2(fog, bridge ? 0.033 : 0.055);
    const wall = train ? 1.82 : 3.18,
      roof = train ? 3.15 : 4.45;
    const ground = new T.Mesh(deck, floor);
    floor.uniforms.stop.value = level;
    floor.uniforms.bend.value = bends[level];
    ground.scale.set(2 * wall + 0.18, 128, 1);
    ground.position.set(0, 0, -53);
    ground.rotation.x = -Math.PI * 0.5;
    scene.add(ground);
    if (!bridge) box(0, roof + 0.1, 53, 18, 0.2, 128, black);
    for (let s = -6; s < 115; s += 6) {
      for (const d of [-1, 1]) {
        const railway = level === 0 && d < 0;
        if (railway) {
          panel(sideWall(true), -4.1, 1.56, s, 6, 3.8, Math.PI * 0.5);
          box(-4, 3.4, s, 0.26, 0.21, 6, black);
          box(-3.31, 0.08, s, 0.24, 0.14, 6, steel);
          box(-3.22, 0.16, s, 0.055, 0.05, 6, yellow);
        } else if (bridge) {
          for (const y of [0.18, 0.64, 1.06])
            box(
              d * wall,
              y,
              s,
              0.095,
              0.086,
              6.04,
              y === 1.06 ? 0xff749c : metal,
            );
          for (const j of [-2, 0, 2])
            box(d * wall, 0.51, s + j, 0.095, 1.02, 0.08, black);
          // Lit windows below the open bridge.
          for (let j = 0; j < 2; j++) {
            const seed = Math.abs(Math.sin(s * 3.13 + d + j * 8));
            const top = 1 + seed * 9;
            const dist = 8 + seed * 7;
            const z = s + j * 3;
            box(d * dist, top - 9, z, 4, 18, 3.8, 0x19152c);
            for (let k = 0; k < 12; k++)
              for (let n = 0; n < 3; n++)
                if (Math.sin(8 * k + z * 2 + n) > 0.08)
                  box(
                    d * (dist - 2.15),
                    top - 0.7 - k * 0.93,
                    z - 1 + n,
                    0.15,
                    0.38,
                    0.54,
                    k % 2 ? 0xe59173 : 0x9caee6,
                  );
          }
        } else
          panel(
            sideWall(train),
            d * wall,
            roof / 2,
            s,
            6,
            roof,
            (-d * Math.PI) / 2,
          );
        if (level === 0 && !railway) {
          panel(
            poster(Math.abs(s / 6) % 3),
            d * (wall - 0.04),
            1.96,
            s + 1.5,
            1.25,
            1.95,
            (-d * Math.PI) / 2,
          );
          box(d * (wall - 0.08), 0.24, s, 0.19, 0.28, 6, black);
        }
        if (train) {
          box(d * 1.58, 0.36, s, 0.48, 0.56, 4.24, black);
          box(d * 1.54, 0.6, s, 0.57, 0.17, 4.26, 0x236070);
          box(d * 1.74, 1, s, 0.14, 0.76, 4.26, 0x21404c);
          box(d * 1.28, 1.54, s + 2.18, 0.052, 3.08, 0.052, 0xa7beb8);
          box(d * 1.25, 2.38, s, 0.054, 0.054, 6, steel);
        } else {
          const x = d * (wall - 0.39);
          box(x, roof * 0.5, s, 0.39, roof, 0.42, metal);
          box(x, roof * 0.5, s - 0.21, 0.25, roof, 0.04, steel);
          for (const y of [0.26, 3.93]) box(x, y, s, 0.55, 0.49, 0.59, black);
          box(x, 1.1, s, 0.425, 0.24, 0.48, 0xb15732);
          box(x, 3.52, s, 0.52, 0.13, 0.54, yellow);
          if (tunnel || bridge || forge) {
            box(x * 0.8, 3.4, s, 0.25, 2.12, 0.41, black, -d * 0.84);
            box(x * 0.8, 3.4, s - 0.22, 0.056, 1.93, 0.12, red, -d * 0.84);
          }
        }
        if (water) {
          for (const [i, y] of [1.01, 1.57, 2.8].entries()) {
            const col = i === 1 ? 0x1b8491 : 0x20515a;
            box(d * 2.9, y, s, 0.43, 0.42, 6.1, col);
            box(d * 2.64, y + 0.12, s, 0.04, 0.05, 6.08, 0x68b8a1);
            for (const z of [-2, 2])
              box(d * 2.9, y, s + z, 0.59, 0.56, 0.14, metal);
          }
          box(d * 2.47, 1.82, s, 0.27, 2.9, 0.27, 0xd3872c);
        }
        if (vault) {
          for (let j = -2; j <= 2; j++) {
            box(d * 2.98, 1.74, s + j, 0.44, 3.43, 0.93, black);
            for (let k = 0; k < 9; k++) {
              box(d * 2.73, 0.34 + k * 0.35, s + j, 0.08, 0.26, 0.88, metal);
              box(
                d * 2.64,
                0.34 + k * 0.35,
                s + j - 0.23,
                0.08,
                0.063,
                0.17,
                (k + j) % 3 ? 0xabf563 : 0xff8622,
              );
            }
          }
          glow(d * 2.46, 1.53, s, 2.9, 4, 0x94ff58);
        }
        if (forge) {
          box(d * 2.96, 1.38, s, 0.32, 2.45, 5.84, 0x92280b);
          for (let j = -5; j <= 5; j++) {
            box(
              d * 2.76,
              1.21,
              s + j * 0.5,
              0.1,
              1.95,
              0.26,
              j % 2 ? 0xf35613 : 0xffb335,
            );
          }
          glow(d * 2.37, 1.05, s, 4.2, 4, 0xff5810);
        }
        const x = d * (wall - 0.21);
        box(x, roof - 0.41, s, 0.24, 0.26, 6, steel);
        box(x, roof - 0.69, s, 0.18, 0.16, 6, tunnel ? 0xad3f25 : 0x88342f);
        box(x * 0.93, roof - 0.94, s - 1, 0.24, 0.25, 0.3, black);
        box(x * 0.93, roof - 0.94, s - 1.17, 0.2, 0.17, 0.08, red);
        glow(x * 0.93, roof - 0.94, s - 1.34, 2, 2, red);
        if (!train && !bridge) {
          box(d * 2.35, 0.04, s + 0.8, 0.33, 0.06, 0.24, 0x4a6974, 0.16);
          box(d * 2.06, 0.02, s + 1.3, 0.2, 0.04, 0.15, 0x63787b);
        }
      }
      box(0, roof - 0.14, s, 2 * wall, 0.26, 0.38, metal);
      for (const d of [-1, 1]) {
        box(d * 0.8, roof - 0.25, s - 2.8, 0.34, 0.22, 3.42, black);
        box(d * 0.8, roof - 0.38, s - 2.8, 0.22, 0.07, 3.27, soft[level]);
        glow(
          d * 0.8,
          roof - 0.52,
          s - 3.68,
          1.46,
          1.24,
          level === 0 ? 0x89e2eb : soft[level],
        );
      }
      if (!train && s % 18 === 6) {
        const y = roof - 0.98;
        box(0, y + 0.42, s, 0.06, 0.72, 0.07, steel);
        panel(
          sign(
            [
              "BLACKWATER →",
              "",
              "PUMP STATION",
              "HIGH WINDS",
              "SIGNAL BOX",
              "HOT ZONE",
              "NO EXIT",
            ][level],
            tunnel || forge,
          ),
          0,
          y,
          s - 0.07,
          3.4,
          0.66,
        );
      }
    }
    if (tunnel) {
      fan = new T.Group();
      fan.position.set(axis(level, 92), 2.12, -92);
      scene.add(fan);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          obj = new T.Mesh(boxGeo, blade);
        obj.scale.set(0.6, 1.8, 0.13);
        obj.rotation.z = a;
        obj.position.set(-Math.sin(a) * 1.31, Math.cos(a) * 1.31, 0);
        fan.add(obj);
      }
      box(0, 2, 92.3, 6, 5, 0.3, 0xff4626);
      glow(0, 2.36, 91.6, 7, 7, 0xf52912);
    }
    for (const { geometry, material, instances } of batches.values()) {
      const mesh = new T.InstancedMesh(geometry, material, instances.length);
      instances.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      scene.add(mesh);
    }
    batches = null;
  }
  function resize(width, height) {
    w = width;
    h = height;
    renderer.setPixelRatio(
      Math.min(1.75, devicePixelRatio, Math.sqrt(1850000 / w / h)),
    );
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = Math.min(77, Math.max(51, 80 - (27 * w) / h));
    camera.updateProjectionMatrix();
    focal = (h * 0.5) / Math.tan((camera.fov * Math.PI) / 360);
  }
  function render(s, t, x, shake, tilt) {
    const mid = axis(stage, s) + x;
    camera.position.set(mid, 1.42 + shake, -s);
    const yaw = Math.atan2(mid - axis(stage, s + 6), 6);
    camera.rotation.set(-0.087, yaw, tilt, "YXZ");
    floor.uniforms.time.value = t;
    for (const l of lamps) {
      const z = -l.position.z - s;
      l.visible = z > 0 && z < 22;
      if (l.visible)
        l.material.opacity = (0.7 + 0.13 * Math.cos(t * 7 + z)) * (1 - z / 25);
    }
    if (fan) fan.rotation.z = t * 0.49;
    renderer.render(scene, camera);
  }
  const v = new T.Vector3();
  function project(x, s, y = 0) {
    v.set(x + axis(stage, s), y, -s).project(camera);
    return {
      x: ((1 + v.x) * w) / 2,
      y: ((1 - v.y) * h) / 2,
      unit: focal / (s + camera.position.z),
    };
  }
  return {
    resize,
    build,
    render,
    project,
    get focal() {
      return focal;
    },
  };
}
