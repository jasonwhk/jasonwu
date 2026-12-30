import * as T from "../first-drop/vendor/three.module.js";

// A tile of snow grains with mipmaps keeps the distant slope stable on small screens.
const grain = new T.DataTexture(
  Uint8Array.from({ length: 256 * 256 }, () => Math.random() * 256),
  256,
  256,
  T.RedFormat,
);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.generateMipmaps = true;
grain.magFilter = T.LinearFilter;
grain.minFilter = T.LinearMipmapLinearFilter;
grain.needsUpdate = true;

export function winterMaterial() {
  const material = new T.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grains = { value: grain };
    shader.vertexShader =
      "varying vec3 terrain;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n terrain=(modelMatrix * instanceMatrix * vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 terrain; uniform sampler2D grains;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 vec2 p=terrain.xz;
 vec3 viewRay=normalize(cameraPosition-terrain);
 float lighting=reflectedLight.directDiffuse.r;
 if (vColor.r>.82 && vColor.b>.8) {
   float coarse=texture2D(grains,p*.014).r-.5;
   float dust=texture2D(grains,p*.18).r-.5;
   float chips=texture2D(grains,p*.52).r;
   float edge=smoothstep(6.48,8.91,abs(p.x)+coarse);
   float cord=p.x*100.+coarse*2.85+sin(p.y*.54)*.6;
   float stripe=sin(cord)*.082+sin(cord*2.)*.022;
   float nearField=1.-smoothstep(.85,3.8,fwidth(cord));
   float ruts=(stripe*nearField+.04*sin(p.x*6.+coarse))*(1.-edge);
   float stria=texture2D(grains,p*vec2(.045,.004)).r-.5;
   float snow=.97+dust*(.24+edge*.34)+coarse*(.19+.28*edge)+ruts+stria*.13;
   snow*=1.-smoothstep(5.5,8.,abs(p.x))*.19;
   float glint=pow(max(0.,dot(viewRay,normalize(vec3(.34,.32,1.)))),17.);
   float lit=smoothstep(.01,.44,lighting);
   // Wrap some warm light around ridges, then add grazing reflection and ice crystals.
   outgoingLight*=snow;
   outgoingLight+=vec3(1.,.82,.69)*lit*(.03+glint*(.085+dust*.16+ruts*.5));
   outgoingLight+=smoothstep(.735,.94,chips)*(.7+glint*2.1)*(.25+lit);
 }else if(vColor.r>.94 && vColor.b<.32 && vColor.g>.36){
   outgoingLight+=vColor*1.7;
 }else{
   vec2 wood=vec2(terrain.x+terrain.z,terrain.y);
   float plank=fract(wood.y*4.);
   float rough=texture2D(grains,wood*vec2(.015,.42)).r;
   outgoingLight*=.72+.34*rough+.22*smoothstep(.0,.07,plank);
 }
 #include <opaque_fragment>
 `,
      );
  };
  return material;
}

function haloTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d"),
    grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [x, a] of [
    [0, 1],
    [0.08, 0.82],
    [0.19, 0.33],
    [0.4, 0.13],
    [1, 0],
  ])
    grad.addColorStop(x, "rgba(255,255,255," + a + ")");
  c.fillStyle = grad;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
export const firCard = new T.PlaneGeometry(1, 1);
const fir = new T.TextureLoader().load("./fir.webp");
fir.colorSpace = T.SRGBColorSpace;
export const firMaterial = new T.MeshBasicMaterial({
  map: fir,
  alphaTest: 0.39,
  side: T.DoubleSide,
});

const roof = new T.ConeGeometry(1, 1, 4);
const glow = new T.SpriteMaterial({
  map: haloTexture(),
  color: 0xffbd63,
  transparent: true,
  fog: false,
  opacity: 0.69,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
const smoke = Array.from(
  { length: 5 },
  (_, i) =>
    new T.SpriteMaterial({
      map: glow.map,
      color: 0xffebdc,
      opacity: 0.38 - i * 0.056,
      transparent: true,
      depthWrite: false,
    }),
);

// Everything in this stretch shares its static geometry and shadow pass.
export function village({
  start,
  add,
  box,
  rand,
  cone,
  pole,
  rock,
  root,
  index,
}) {
  const dark = 0x342c2b,
    iron = 0x263244,
    snow = 0xfafcff,
    light = 0xffce73;
  const smokePuffs = [];
  function sprite(mat, x, y, z, size) {
    const o = new T.Sprite(mat);
    o.position.set(x, y, z);
    o.scale.setScalar(size);
    root.add(o);
    return o;
  }
  function lantern(x, s) {
    const d = Math.sign(x),
      z = -s;
    add(pole, iron, x, 2.4, z, 0.094, 4.8, 0.094);
    add(pole, iron, x, 0.55, z, 0.165, 1.1, 0.165);
    box(iron, x - 0.43 * d, 4.43, z, 1.1, 0.102, 0.12);
    box(iron, x - 0.32 * d, 4.13, z, 0.85, 0.085, 0.085, 0, 0, -d * 0.77);
    const a = x - 0.92 * d;
    box(iron, a, 4.23, z, 0.07, 0.45, 0.07);
    box(light, a, 3.87, z, 0.38, 0.64, 0.38);
    for (const u of [-1, 1])
      for (const v of [-1, 1])
        box(iron, a + u * 0.19, 3.87, z + v * 0.19, 0.036, 0.66, 0.036);
    box(iron, a, 3.52, z, 0.51, 0.095, 0.51);
    add(cone, iron, a, 4.29, z, 0.44, 0.32, 0.44);
    add(cone, snow, a, 4.37, z, 0.39, 0.27, 0.39);
    sprite(glow, a, 3.86, z + 0.29, 4.7);
  }
  function chalet(x, s, floors) {
    const dir = -Math.sign(x),
      z = -s,
      h = floors * 2.9;
    const wood = [0x724531, 0x985e3c, 0x533331, 0x976d50][
      Math.floor(rand() * 4)
    ];
    const wall = rand() < 0.4 ? 0xd4b992 : wood;
    box(wall, x, h * 0.5 - 0.4, z, 8, h + 1.1, 10);
    box(0xb9a894, x, 1.12, z, 8.1, 3.2, 10.06);
    for (let i = 0; i < 8; i++)
      box(wood, x, h + 0.15 + i * 0.26, z, 8 - i * 0.98, 0.29, 10);
    for (const d of [-1, 1]) {
      const xx = x + d * 2.32;
      box(dark, xx, h + 0.94, z, 5.45, 0.32, 11.5, 0, 0, -d * 0.46);
      box(snow, xx, h + 1.26, z, 5.5, 0.42, 11.65, 0, 0, -d * 0.46);
      box(dark, x + d * 3.93, h / 2, z + 5.06, 0.22, h, 0.18);
    }
    box(0x756156, x + 1.55, h + 2.32, z - 2, 0.87, 2.1, 1.0);
    box(snow, x + 1.55, h + 3.4, z - 2, 1.12, 0.2, 1.2);
    if (rand() < 0.74)
      for (let k = 0; k < 5; k++) {
        const puff = sprite(
          smoke[k],
          x + 1.55 + k * 0.48,
          h + 3.77 + k * 0.74,
          z - 2,
          2.2 + k * 1.2,
        );
        smokePuffs.push([puff, puff.position.x, k]);
      }
    for (let f = 0; f < floors; f++) {
      const y = f * 2.9 + 1.47;
      const beam = x + dir * 4.12;
      box(dark, beam, y + 1.28, z, 0.2, 0.17, 10.2);
      box(dark, x, y + 1.28, z + 5.06, 8, 0.17, 0.19);
      for (let i = -1; i <= 1; i++) {
        const a = x + i * 2.44;
        box(dark, a, y, z + 5.08, 1.39, 1.87, 0.11);
        box(rand() < 0.45 ? light : 0x435268, a, y, z + 5.16, 1.08, 1.5, 0.06);
        box(dark, a, y, z + 5.21, 0.075, 1.54, 0.08);
        box(dark, a, y + 0.24, z + 5.23, 1.12, 0.073, 0.06);
        box(snow, a, y - 0.83, z + 5.22, 1.49, 0.136, 0.3);
        for (const d of [-1, 1])
          box(0x473633, a + d * 0.91, y, z + 5.11, 0.42, 1.82, 0.15);
      }
      for (let i = 0; i < 4; i++) {
        const b = z - 3.63 + i * 2.42;
        box(dark, beam, y, b, 0.15, 1.9, 1.54);
        box(
          rand() < 0.48 ? light : 0x546371,
          beam + dir * 0.1,
          y,
          b,
          0.12,
          1.55,
          1.19,
        );
        box(dark, beam + dir * 0.17, y, b, 0.08, 1.65, 0.09);
        box(dark, beam + dir * 0.18, y + 0.21, b, 0.08, 0.08, 1.3);
      }
      if (f > 0) {
        box(wood, beam + dir * 0.4, y - 1.11, z, 1.27, 0.23, 10.35);
        box(wood, beam + dir * 1.05, y - 0.12, z, 0.13, 0.13, 10.35);
        box(snow, beam + dir * 1.05, y - 0.025, z, 0.18, 0.1, 10.35);
        for (let i = 0; i < 31; i++)
          box(
            dark,
            beam + dir * 1.05,
            y - 0.61,
            z - 5 + i / 3,
            0.09,
            0.92,
            0.106,
          );
      }
    }
  }
  function tower(x, s) {
    const z = -s;
    box(0xd8c6a9, x, 8, z, 5.5, 16, 5.5);
    for (let j = 0; j < 4; j++) {
      const y = 13.7,
        angle = (j * Math.PI) / 2;
      for (let d = -1; d <= 1; d += 2) {
        const a = x + Math.sin(angle) * 2.77 + d * Math.cos(angle) * 0.83;
        const b = z + Math.cos(angle) * 2.77 - d * Math.sin(angle) * 0.83;
        box(0x242338, a, y, b, 1.04, 2.34, 0.1, 0, angle);
      }
    }
    for (const y of [10, 12, 16]) box(snow, x, y, z, 5.95, 0.22, 5.95);
    add(roof, 0x2d3f51, x, 21, z, 4.51, 10, 4.51, 0, Math.PI / 4);
    box(iron, x, 26.42, z, 0.1, 1.45, 0.1);
    box(iron, x, 26.64, z, 0.77, 0.1, 0.1);
    add(pole, 0xe5c996, x, 11, z + 2.81, 0.94, 0.13, 0.94, Math.PI / 2);
    box(iron, x - 0.16, 11.2, z + 2.9, 0.09, 0.68, 0.08, 0, 0, 0.61);
    box(iron, x + 0.21, 11.16, z + 2.92, 0.1, 0.56, 0.08, 0, 0, -0.96);
  }
  box(snow, 0, -0.17, -start - 40, 142, 0.34, 80);
  const block = (start + 40) / 80;
  for (const d of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const x = d * (12.42 + rand() * 0.63),
        s = start + 4 * i;
      add(
        rock,
        snow,
        x,
        -0.36,
        -s,
        1.92,
        0.98 + rand() * 0.61,
        4.88,
        0,
        0.08 * rand(),
      );
      add(
        rock,
        snow,
        x - d * 0.54,
        -0.22,
        -s,
        1.02,
        0.58 + rand() * 0.4,
        3.36,
        0,
        -0.04,
      );
    }
    for (let i = 0; i < 4; i++)
      lantern(d * 11.4, start + i * 20 + (d > 0 ? 7 : 15));
    const built =
      d === 1 ? block % 4 !== 2 : block % 4 === 2 || block % 4 === 3;
    if (built) {
      for (let j = 0; j < 5; j++) {
        const center = start + 8 + 15.55 * j;
        if (j === 3 && block % 3 === 1 && d === 1) tower(d * 15, center);
        else
          chalet(d * (16.8 + rand() * 1.7), center, 2 + Math.floor(rand() * 3));
      }
    }
    for (let i = 0; i < (built ? 6 : 15); i++)
      pine(
        d * (built ? 24 + rand() * 17 : 13 + rand() ** 2 * 14),
        start + rand() * 80,
        5 + rand() * 9,
      );
    if (!built && block % 2 === 0) chalet(d * 24, start + 60, 2);
  }
  function pine(x, s, h) {
    // Crossed Cycles renders hold up at piste speed without drawing every needle.
    const angle = (rand() - 0.5) * 0.8;
    for (let j = 0; j < 2; j++)
      add(
        firCard,
        [0xffffff, 0xffd5bf, 0x899fcb][index],
        x,
        h * 0.45,
        -s,
        0.75 * h,
        h,
        1,
        0,
        angle + (j * Math.PI) / 2,
      );
  }
  return { pine, smokePuffs };
}
