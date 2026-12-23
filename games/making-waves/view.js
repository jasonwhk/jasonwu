'use strict';
/* Paints the pool: sunlight goes through the moving surface, bends, and lands on a tiled floor. */
const View = (() => {
  const { W, H, PAD, NX, NY } = Water;
  const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
  const FRAG = `#version 300 es
precision highp float;
uniform highp sampler2D water; // slope x, slope y, curvature, crest height
uniform vec4 walls[4], shoals[2]; uniform vec3 things[12]; uniform float map, time;
in vec2 uv; out vec4 col;
const vec2 SIZE = vec2(${W}., ${H}.);
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float box(vec2 p, vec4 r) { vec2 d = abs(p - r.xy - r.zw * .5) - r.zw * .5; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
float oval(vec2 p, vec4 o) { return (length((p - o.xy) / o.zw) - 1.) * min(o.z, o.w); }
vec3 tiles(vec2 p) {
  vec2 c = floor(p / 4.), f = abs(fract(p / 4.) - .5) * 4.;
  vec3 t = mix(vec3(.13, .68, .76), vec3(.22, .77, .82), hash(c));
  float lane = min(abs(p.x - 38.), abs(p.x - 106.));
  bool on = (lane < 2. && p.y > 12. && p.y < 148.) || (lane < 6. && (abs(p.y - 14.) < 2. || abs(p.y - 146.) < 2.));
  if (on) t = mix(vec3(.04, .27, .55), vec3(.07, .33, .62), hash(c));
  return mix(t, vec3(.62, .9, .92), smoothstep(1.72, 1.9, max(f.x, f.y)) * .55);
}
vec3 ramp(float a) {
  vec3 c = mix(vec3(.10, .05, .33), vec3(.20, .27, .74), smoothstep(.04, .34, a));
  c = mix(c, vec3(.16, .74, .80), smoothstep(.34, .8, a));
  return mix(c, vec3(1., .86, .30), smoothstep(.8, 1.7, a));
}
void main() {
  vec2 p = uv * SIZE;
  vec4 w = texture(water, (p + ${PAD}. + .5) / vec2(${NX}., ${NY}.));
  float steep = length(w.xy); vec2 g = w.xy / (1. + steep * .9);
  float shoal = 0., rim = 0.;
  for (int i = 0; i < 2; i++) if (shoals[i].z > 0.) { float d = oval(p + g * 7., shoals[i]); shoal = max(shoal, smoothstep(.5, -.5, d)); rim = max(rim, smoothstep(5., 0., d) * step(0., d)); }
  vec2 q = p + g * mix(13., 5., shoal);                       // where the bent ray meets the floor
  vec3 c = tiles(q);
  c = mix(c, vec3(.98, .86, .60) * (.93 + .1 * hash(floor(q / 2.))), shoal * .85);
  c *= 1. - rim * .28;
  float net = sin(q.x * .21 + time * .5 + sin(q.y * .17 - time * .4) * 1.6) * sin(q.y * .24 - time * .45 + sin(q.x * .15 + time * .3) * 1.7);
  float light = 1. / max(.42, 1. + w.z * 7.);                 // a crest is a lens: it gathers the light
  light = light / (1. + max(0., light - 1.) * .35) + pow(1. - abs(net), 6.) * .10;
  c *= mix(vec3(1.), vec3(light), .85);
  for (int i = 0; i < 12; i++) if (things[i].z > 0.) c *= 1. - .34 * smoothstep(things[i].z + 1.5, things[i].z - 2.5, length((q - things[i].xy - vec2(5., 7.)) * vec2(1., 1.25)));
  for (int i = 0; i < 4; i++) if (walls[i].z > 0.) c *= 1. - .42 * smoothstep(1.5, -1.5, box(q - vec2(4., 6.), walls[i]));
  if (map > 0.) {
    vec3 m = ramp(w.w) * mix(1., light, .22);
    c = mix(c, m, map * .86);
  }
  vec3 n = normalize(vec3(-w.xy * 2.2, 1.));
  c += vec3(1., .98, .9) * pow(max(0., dot(n, normalize(vec3(-.36, -.46, 1.)))), 90.) * smoothstep(.05, .3, steep) * mix(.75, .2, map);
  c += vec3(.75, .93, 1.) * dot(w.xy, vec2(.6, .8)) * .34 * (1. - map * .6);
  for (int i = 0; i < 4; i++) if (walls[i].z > 0.) {
    float d = box(p, walls[i]);
    vec3 stone = vec3(1., .95, .86) * (.95 + .05 * hash(floor(p / 1.)));
    stone = mix(vec3(.93, .42, .30), stone, smoothstep(-1.1, -1.5, d));
    c = mix(c, stone, smoothstep(.2, -.2, d));
  }
  c *= 1. - .25 * smoothstep(5., 0., min(p.x, p.y));
  col = vec4(c, 1.);
}`;

  function make(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) return null;
    let U, tex;
    const data = new Float32Array(NX * NY * 4);
    function setup() {
      const prog = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
        gl.attachShader(prog, s);
      }
      gl.linkProgram(prog); gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, NX, NY, 0, gl.RGBA, gl.FLOAT, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      U = Object.fromEntries(['walls', 'shoals', 'things', 'map', 'time'].map(n => [n, gl.getUniformLocation(prog, n)]));
    }
    setup();
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', setup);
    const flat = (list, count, size) => { const a = new Float32Array(count * size); (list || []).slice(0, count).forEach((v, i) => a.set(v, i * size)); return a; };

    return function draw(pool, level, things, map, time) {
      const scale = Math.min(2, window.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale);
      if (!w || !h || gl.isContextLost()) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const u = pool.now, wall = pool.wall, power = pool.power;
      for (let j = 1; j < NY - 1; j++) for (let k = j * NX + 1, end = k + NX - 2; k < end; k++) {
        const o = k * 4, c = u[k];
        if (wall[k]) { data[o] = data[o + 1] = data[o + 2] = data[o + 3] = 0; continue; }
        const l = wall[k - 1] ? c : u[k - 1], r = wall[k + 1] ? c : u[k + 1], a = wall[k - NX] ? c : u[k - NX], b = wall[k + NX] ? c : u[k + NX];
        data[o] = (r - l) / 2; data[o + 1] = (b - a) / 2; data[o + 2] = l + r + a + b - 4 * c; data[o + 3] = Math.sqrt(2 * power[k]);
      }
      gl.viewport(0, 0, w, h);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NY, gl.RGBA, gl.FLOAT, data);
      gl.uniform4fv(U.walls, flat(level.walls, 4, 4)); gl.uniform4fv(U.shoals, flat(level.shallows, 2, 4)); gl.uniform3fv(U.things, flat(things, 12, 3));
      gl.uniform1f(U.map, map); gl.uniform1f(U.time, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  }
  return { make };
})();
