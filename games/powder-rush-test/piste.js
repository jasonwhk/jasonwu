import * as T from "three";
export const clamp = (v, l, h) => Math.max(l, Math.min(v, h));
const { sin } = Math;
const run = new URLSearchParams(location.search).get("run");
export const night = run === "night";
export const forest = run === "forest";
export const finish = forest ? 1800 : night ? 840 : 720;
const spacing = forest ? 60 : night ? 36 : 38;
// Sharp corners: where each starts, how long it is and how far the piste
// shifts sideways (right is positive). Too fast, and the skis slide outwards.
export const corners = (
  forest
    ? [
        [330, 40, 14],
        [700, 42, -15],
        [840, 40, 14],
        [1180, 40, -14],
        [1480, 40, 14],
      ]
    : night
      ? [
          [186, 44, -13],
          [516, 44, 13],
          [756, 44, -13],
        ]
      : [
          [346, 42, 13],
          [656, 44, -13],
        ]
).map(([s, length, shift]) => ({ s, length, shift }));
export const cornerSpeed = 27;
export const cornerAt = (s) =>
  corners.find((c) => s > c.s - 4 && s < c.s + c.length + 2);
// Places to carry on from after a fall. Only the long run has them.
export const checkpoints = forest ? [480, 900, 1400] : [];
export const gates = Array.from(
  { length: forest ? 29 : night ? 22 : 18 },
  (_, i) => ({
    s: 32 + spacing * i,
    x: night
      ? [
          0, -3.3, 1.9, 4.2, -2.7, -3.5, 2.4, -3.8, 2.7, 3.8, -2.9, 3.6, -2.7,
          -4.2, 2.7, 4.2, -3.7, 2.7, -3.6, 4.3, 2.6, -2.3,
        ][i]
      : i === 0
        ? 0
        : forest
          ? (i % 2 ? 1 : -1) * (2.3 + 1.1 * sin(i * 1.77))
          : (i % 2 ? 1 : -1) * (2.95 + 1.23 * sin(i * 1.77)),
    width: forest ? 2.6 : night ? 2.45 : i < 6 ? 3.5 : 3,
  }),
);
// A smooth training line crosses the centre of each gate and lines up
// the jumps. Both the snow dye and the timed practice runs use this path.
export function raceLine(s) {
  const i = clamp(Math.floor((s - gates[0].s) / spacing), 0, gates.length - 1);
  const a = gates[i],
    b = gates[i + 1] || { x: 0, s: finish };
  const t = clamp((s - a.s) / (b.s - a.s), 0, 1);
  return a.x + (b.x - a.x) * t * t * (3 - 2 * t);
}
export const lips = forest
  ? [200, 560, 1010, 1330, 1620]
  : night
    ? [86, 266, 410, 590, 698]
    : [128, 280, 432, 584];
// s increases downhill, x is the skier's displacement from the local centre line.
export function centre(s) {
  let x = 0;
  for (const c of corners) {
    const t = clamp((s - c.s) / c.length, 0, 1);
    x += c.shift * t * t * (3 - 2 * t);
  }
  return x + sway(s);
}
function sway(s) {
  if (forest)
    return 9 * sin(s * 0.019) - 4.5 * sin(s * 0.034) + 1.6 * sin(s * 0.058);
  if (night)
    return 10.3 * sin(s * 0.041) - 5.8 * sin(s * 0.058) + 1.4 * sin(s * 0.094);
  return 9 * sin(s * 0.022) - 5 * sin(s * 0.039) + 2.4 * sin(s * 0.061);
}
export function heading(s) {
  return Math.atan((centre(s + 1) - centre(s - 1)) * 0.5);
}
// Signed vertical fall per metre of downhill progress. Each jump has a
// long landing face before the next compression and change of direction.
function forestPitches() {
  const list = [[-42, 0.4]];
  for (let s = 0; s < finish - 20; s += 30) {
    let fall = 0.5 + 0.2 * sin(s * 0.021) + 0.13 * sin(s * 0.053 + 1);
    lips.forEach((lip, i) => {
      if (s > lip - 20 && s < lip + 52)
        fall = Math.max(fall, i === 2 ? 0.8 : 0.66);
    });
    list.push([s, fall]);
  }
  return [
    ...list,
    [finish - 4, 0.3],
    [finish + 12, 0.13],
    [finish + 260, 0.13],
  ];
}
const pitches = forest
  ? forestPitches()
  : night
    ? [
        [-42, 0.43],
        [0, 0.54],
        [24, 0.86],
        [51, 0.39],
        [79, 0.64],
        [112, 0.69],
        [147, 0.28],
        [180, 0.77],
        [202, 0.87],
        [228, 0.25],
        [258, 0.61],
        [301, 0.66],
        [324, 0.23],
        [354, 0.78],
        [372, 0.82],
        [390, 0.46],
        [406, 0.76],
        [448, 0.82],
        [472, 0.28],
        [507, 0.91],
        [550, 0.35],
        [582, 0.63],
        [626, 0.66],
        [652, 0.24],
        [690, 0.74],
        [739, 0.76],
        [761, 0.31],
        [807, 0.88],
        [833, 0.25],
        [845, 0.12],
        [1050, 0.12],
      ]
    : [
        [-42, 0.38],
        [0, 0.57],
        [23, 0.81],
        [47, 0.59],
        [74, 0.24],
        [91, 0.32],
        [121, 0.62],
        [157, 0.66],
        [182, 0.25],
        [215, 0.84],
        [247, 0.32],
        [273, 0.69],
        [314, 0.74],
        [335, 0.28],
        [370, 0.92],
        [406, 0.39],
        [427, 0.78],
        [472, 0.82],
        [501, 0.23],
        [527, 0.55],
        [545, 0.32],
        [579, 0.65],
        [621, 0.7],
        [646, 0.25],
        [685, 0.82],
        [715, 0.32],
        [730, 0.14],
        [930, 0.14],
      ];
// Integrate once so the skis, scenery, physics and both cameras sample
// the same continuous terrain. Store the banking at each metre as well.
const descent = new Float64Array(finish + 256),
  banks = new Float64Array(descent.length);
let segment = 0;
for (let i = 1; i < descent.length; i++) {
  const s = i - 48;
  while (segment < pitches.length - 2 && s > pitches[segment + 1][0]) segment++;
  const [a, start] = pitches[segment],
    [b, end] = pitches[segment + 1];
  const t = clamp((s - a - 0.5) / (b - a), 0, 1);
  descent[i] = descent[i - 1] + start + (end - start) * t * t * (3 - 2 * t);
  // Raise the outside of a bend. Keep banks shallow near the takeoffs.
  const bend = heading(s + 9) - heading(s - 9);
  const distance = Math.min(...lips.map((l) => Math.abs(s - l - 14)));
  banks[i] =
    -0.18 *
    Math.tanh(bend * 3) *
    (0.35 + 0.65 * clamp((distance - 21) / 12, 0, 1));
}
function sample(profile, s) {
  const row = clamp(s + 48, 0, profile.length - 1.00001);
  const i = Math.floor(row);
  return profile[i] + (profile[i + 1] - profile[i]) * (row - i);
}
export function elevation(s) {
  return descent[48] - sample(descent, s);
}
export const drop = Math.round(-elevation(finish));
export const bigJump = lips[2];
export const gap = 17;
// Keep both flags within the fences and visible from a jump.
for (const gate of gates) {
  gate.width = Math.min(gate.width, 6.7 - Math.abs(gate.x));
  const lip = lips.find((l) => gate.s > l && gate.s - l < 23);
  gate.extension = lip === bigJump ? 3.5 : lip ? 1.88 : 0;
}
export function banking(s) {
  // Blend the bank through the takeoff and landing transitions.
  return (
    (sample(banks, s - 5) + 2 * sample(banks, s) + sample(banks, s + 5)) * 0.25
  );
}
export function height(s, x = 0) {
  const grade = elevation(s);
  const bank = banking(s) * x;
  const berm = clamp((Math.abs(x) - 6.65) / 1.9, 0, 1);
  let rise = 0;
  for (const lip of lips) {
    const t = s - lip;
    if (t >= -10 && t < 7) {
      const a = t < 0 ? (t + 10) / 10 : 1 - t / 7;
      rise =
        (lip === bigJump ? 1.88 : 1.39) *
        a *
        a *
        (lip === bigJump ? 1 : 1 - clamp((Math.abs(x) - 3.4) / 2.3, 0, 1));
    }
  }
  return (
    grade +
    bank +
    0.018 * x * x * 0.16 +
    rise +
    berm *
      berm *
      (1.17 +
        0.28 * sin(s * 0.92 + x) +
        0.21 * sin(s * 2.7 + x * 1.7) +
        0.095 * sin(6 * x + 4.3 * s) +
        0.06 * sin(16 * x - 9.22 * s)) +
    0.024 * sin(s * 0.95 + x * 0.4) * sin(x * 1.77)
  );
}
export function slope(s, x = 0) {
  return (height(s + 0.42, x) - height(s - 0.42, x)) / 0.84;
}
export function ground(s, x = 0) {
  return new T.Vector3(centre(s) + x, height(s, x), -s);
}
export function section(first, length, material, coarse = false) {
  const across = 144,
    along = length * (coarse ? 1 : forest ? 2 : 4);
  const geometry = new T.PlaneGeometry(1, 1, across, along);
  const attr = geometry.attributes.position;
  const line = new Float32Array(attr.count);
  geometry.setAttribute("guideX", new T.BufferAttribute(line, 1));
  for (let j = 0; j <= along; j++)
    for (let i = 0; i <= across; i++) {
      const index = j * (across + 1) + i,
        s = first + length - (j * length) / along;
      const x = i === 0 ? -38 : i === across ? 38 : (i - across / 2) * 0.138;
      attr.setXYZ(index, centre(s) + x, height(s, clamp(x, -9.6, 9.6)), -s);
      geometry.attributes.uv.setXY(index, x, s);
      line[index] = raceLine(s);
    }
  // Remove complete rows of the piste at the ice cut. Preserve the same
  // takeoff and landing edges in the coarse and detailed meshes.
  if (first <= bigJump + gap && first + length >= bigJump) {
    const keep = [],
      indices = geometry.index.array;
    for (let row = 0; row < along; row++) {
      const s = first + length - ((row + 0.5) * length) / along;
      if (s > bigJump && s < bigJump + gap) continue;
      const start = row * across * 6;
      keep.push(...indices.subarray(start, start + across * 6));
    }
    geometry.setIndex(keep);
  }
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}
// A short rolling height field stores the actual ski grooves. Red is the
// pressure under each ski. The texture covers 32 m before wrapping.
export function snowSurface(cord) {
  cord.wrapS = cord.wrapT = T.RepeatWrapping;
  cord.anisotropy = 4;
  const pixels = new Uint8Array(256 * 512);
  const grooves = new T.DataTexture(pixels, 256, 512, T.RedFormat);
  grooves.minFilter = grooves.magFilter = T.LinearFilter;
  grooves.wrapT = T.RepeatWrapping;
  grooves.needsUpdate = true;
  let previous = null;
  function clear() {
    pixels.fill(0);
    previous = null;
    grooves.needsUpdate = true;
  }
  function carve(s, x, air, lean) {
    const row = Math.floor(16 * s);
    if (previous === null || row < previous.row) previous = { x, row: row - 1 };
    if (row === previous.row) return;
    for (let i = previous.row + 1; i <= row; i++) {
      const line = (i & 511) * 256;
      pixels.fill(0, line, line + 256);
      if (air > 0.04) continue;
      const middle =
        128 +
        16 *
          (previous.x +
            ((x - previous.x) * (i - previous.row)) / (row - previous.row));
      for (const side of [-1, 1]) {
        const c = middle + side * 2.55;
        for (let k = Math.floor(c) - 1; k <= Math.ceil(c) + 1; k++)
          pixels[line + k] = Math.round(
            255 * Math.exp(-1.25 * (k - c) ** 2) * (0.72 + side * lean * 0.26),
          );
      }
    }
    previous = { x, row };
    grooves.needsUpdate = true;
  }
  const flecks = new T.DataTexture(
    Uint8Array.from({ length: 512 * 512 }, () => Math.random() * 256),
    512,
    512,
    T.RedFormat,
  );
  flecks.wrapS = flecks.wrapT = T.RepeatWrapping;
  flecks.magFilter = T.LinearFilter;
  flecks.minFilter = T.LinearMipmapLinearFilter;
  flecks.generateMipmaps = true;
  flecks.needsUpdate = true;
  const guide = { value: 1 };
  const progress = { value: 0 },
    contact = { value: new T.Vector3() };
  const material = new T.MeshStandardMaterial({
    color: 0xf2f6ff,
    roughness: 0.72,
  });
  material.onBeforeCompile = (shader) => {
    if (night) shader.defines.NIGHT = 1;
    Object.assign(shader.uniforms, {
      grains: { value: flecks },
      pisteMap: { value: cord },
      tracks: { value: grooves },
      progress,
      guide,
      contact,
    });
    const shared = `
 uniform sampler2D tracks;
 uniform float progress;
 varying vec2 snowUV;varying float offsetFromLine;uniform float guide;
 float cut(vec2 u){
 float dist=progress-u.y;
 return texture2D(tracks,u/vec2(16.,32.)+vec2(.5,0.)).r*step(0.,dist)*(1.-smoothstep(18.,26.,dist));
 }
 `;
    shader.vertexShader =
      "attribute float guideX;\n" +
      shared +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 snowUV=uv;offsetFromLine=uv.x-guideX;
 transformed.y-=cut(uv)*.034;`,
      );
    shader.fragmentShader =
      shared +
      "uniform sampler2D grains; uniform sampler2D pisteMap; uniform vec3 contact;\n" +
      shader.fragmentShader
        .replace(
          "#include <normal_fragment_maps>",
          `
 #include <normal_fragment_maps>
 vec2 p=snowUV;
 float edge=smoothstep(5.8,8.5,abs(p.x));
 vec2 q=mat2(.882,.471,-.471,.882)*p;
 float drift=texture2D(grains,q*.0016).r-.5;
 float broad=texture2D(grains,q*.0073).r-.5;
 // The packed field stores elevation, polishing and churn. Rotate a second
 // sample across the piste for a less uniform snowbank.
 vec2 iceUV=vec2(p.x/6.4 + .011*sin(p.y*.35)+.003*drift,p.y/13.7);
 vec3 packedIce=texture2D(pisteMap,iceUV).rgb;
 float ridge=packedIce.r-.54;
 float polished=packedIce.g;
 float dust=packedIce.b-.5;
 float powder=texture2D(pisteMap,q*.284).b-.5;
 float crystal=texture2D(grains,q*.218).r;
 float groove=cut(p);
 float side=cut(p+vec2(.045,0.))-cut(p-vec2(.045,0.));
 vec2 stepUV=vec2(.0013,0.);
 float nx=texture2D(pisteMap,iceUV-stepUV).r-texture2D(pisteMap,iceUV+stepUV).r;
 float nz=texture2D(pisteMap,iceUV+stepUV.yx).r-texture2D(pisteMap,iceUV-stepUV.yx).r;
 float nearField=1.-smoothstep(8.,32.,length(vViewPosition));
 float relief=(.58+.96*edge)*nearField;
 vec3 perturb=vec3(nx*relief-side*.39+drift*.076+powder*(.07+.24*edge),0.,nz*relief*.56+broad*.069+dust*.082);
 normal=normalize(normal+mat3(viewMatrix)*perturb);
 float gloss=clamp(.19+polished*.89+groove*.5-edge*.72,0.,1.);
 roughnessFactor=.69-.38*gloss;
 diffuseColor.rgb*=.79+dust*.13+powder*(.11+.39*edge)+broad*.106+ridge*.53-groove*.36-edge*.18+drift*.092;
 diffuseColor.rgb*=1.-gloss*.155;`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 vec3 ray=normalize(vViewPosition);
 vec3 sun=normalize(mat3(viewMatrix)*vec3(-.32,.19,-1.));
 float shine=pow(max(0.,dot(ray,reflect(-sun,normal))),mix(10.,48.,gloss));
 float direct=smoothstep(.03,.38,reflectedLight.directDiffuse.r);
 float transmission=pow(max(0.,dot(-ray,sun)),6.);
 float gleam=(.145*transmission+.54*shine)*(.26+gloss);
 outgoingLight+=direct*vec3(1.,.72,.5)*gleam;
 // Cold skylight reflected from the compacted line and amber spill
 // from each row of lanterns. Their offset matches the village layout.
 float along=mod(p.y-(p.x>0.?5.:12.)+9.,18.)-9.;
 vec2 delta=vec2(abs(p.x)-6.83,along);
 #ifdef NIGHT
 outgoingLight+=vec3(.92,.44,.17)*exp(-dot(delta,delta)*.074);
 outgoingLight+=vec3(.18,.46,.91)*exp(-dot(delta,delta)*.016)*gloss;
 #else
 outgoingLight+=vec3(.39,.17,.052)*exp(-dot(delta,delta)*.18);
 #endif
 outgoingLight+=vec3(.126,.19,.3)*gloss*(1.-direct)*(.68+shine*.62);
 outgoingLight*=1.-.28*smoothstep(5.6,7.15,abs(p.x))*(1.-smoothstep(7.2,8.5,abs(p.x)));
 // Roll off sunlit whites while retaining small specular reflections.
 outgoingLight=outgoingLight/(1.+max(outgoingLight-.61,0.)*.63);
 float dx=p.x-contact.x+(progress-p.y)*contact.z;
 float z=progress-p.y;
 float occlusion=exp(-dx*dx*6.-z*z*1.35);
 float ski=abs(dx)-.16;
 occlusion+=exp(-ski*ski*195.-z*z*z*z*1.42);
 outgoingLight*=1.-.33*occlusion*exp(-contact.y*3.);
 outgoingLight+=vec3(1.,.94,.76)*smoothstep(.774,.975,crystal)*(.13+direct*(.87+shine*2.5));
 // Intermittent dye, feathered into the snow and faded near the skis.
 float ahead=p.y-progress;
 float dye=(1.-smoothstep(.055,.185+abs(dust)*.16,abs(offsetFromLine)))*smoothstep(1.7,5.,ahead)*(1.-smoothstep(35.,57.,ahead));
 float dash=1.-smoothstep(1.15,1.51,abs(mod(p.y,4.)-2.));
 outgoingLight*=mix(vec3(1.),vec3(.09,.54,.88),dye*guide*dash*.84);
 #ifdef NIGHT
 outgoingLight+=vec3(.05,.46,.81)*dye*guide*dash*.74;
 #endif
 #include <opaque_fragment>`,
        );
  };
  return { material, progress, guide, carve, clear, contact };
}
