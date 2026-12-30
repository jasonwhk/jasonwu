import { createWorld, course, routes, clamp } from "./world.js";
const $ = (id) => document.getElementById(id);
let world,
  route,
  state = "menu",
  p,
  index = 0,
  best,
  samples,
  elapsed = 0,
  penalties = 0,
  gate = 0,
  hits = 0,
  chain = 0,
  jumps = 0,
  noticeUntil = 0,
  pointer = null;
const keys = new Set();
let audio,
  sound = false;
function effect(kind) {
  if (!audio || !sound) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  const [start, end, seconds] = {
    gate: [590 + chain * 32, 1180 + chain * 40, 0.12],
    miss: [220, 90, 0.18],
    crash: [119, 28, 0.32],
    jump: [350, 930, 0.32],
    finish: [488, 1464, 0.48],
  }[kind];
  osc.type = kind === "crash" ? "sawtooth" : "sine";
  osc.frequency.setValueAtTime(start, now);
  osc.frequency.exponentialRampToValueAtTime(end, now + seconds);
  gain.gain.setValueAtTime(0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start();
  osc.stop(now + seconds);
}
$("audio").onclick = () => {
  try {
    audio ??= new AudioContext();
    audio.resume();
    sound = !sound;
    $("audio").textContent = sound ? "Sound on" : "Sound off";
    $("audio").setAttribute("aria-pressed", sound);
    effect("jump");
  } catch {
    $("audio").textContent = "No audio";
  }
};
function time(t) {
  const ticks = Math.round(t * 100);
  return (
    Math.floor(ticks / 6000) +
    ":" +
    ((ticks % 6000) / 100).toFixed(2).padStart(5, "0")
  );
}
function key() {
  return "powder-rush.1." + index;
}
function show(next) {
  state = next;
  $("menu").hidden = $("home").hidden = next !== "menu";
  $("race").hidden = $("pause").hidden = next !== "run";
  $("overlay").hidden = next === "menu" || next === "run";
  pointer = null;
  keys.clear();
}
function reset() {
  p = {
    x: 0,
    target: 0,
    v: 0,
    lean: 0,
    s: 0,
    y: 0,
    speed: 9,
    spin: 0,
    air: 0,
    boost: 0,
    hit: 0,
  };
  elapsed = penalties = gate = hits = chain = jumps = noticeUntil = 0;
  samples = [];
  $("call").textContent = "";
}
function choose(n) {
  index = (n + routes.length) % routes.length;
  route = course(index);
  reset();
  world.load(route);
  best = null;
  try {
    const record = JSON.parse(localStorage.getItem(key()));
    if (Number.isFinite(record?.score) && Array.isArray(record.samples))
      best = record;
  } catch {}
  $("course").textContent = route.r.name;
  $("level").textContent = route.r.level;
  $("record").textContent =
    route.finish +
    " m · " +
    (best ? "Best " + time(best.score) : route.r.count + " gates");
  show("menu");
}
function start() {
  last = performance.now();
  route = course(index);
  reset();
  show("run");
  hud();
}
function sheet(mode, tag, title, copy, button, action, alt, action2) {
  show(mode);
  $("tag").textContent = tag;
  $("title").textContent = title;
  $("copy").innerHTML = copy;
  $("primary").textContent = button;
  $("primary").onclick = action;
  $("secondary").hidden = !alt;
  $("secondary").textContent = alt;
  $("secondary").onclick = action2;
  $("exit").hidden = mode === "help";
  $("primary").focus({ preventScroll: true });
}
function resume() {
  last = performance.now();
  p.target = p.x;
  show("run");
}
function pause() {
  if (state === "run")
    sheet(
      "pause",
      route.r.name,
      "Paused",
      "Slide left or right to steer. Pass between the flags to build speed.",
      "Resume",
      resume,
      "Restart",
      start,
    );
}
$("start").onclick = start;
$("pause").onclick = pause;
$("next").onclick = () => choose(index + 1);
$("prev").onclick = () => choose(index - 1);
$("exit").onclick = () => choose(index);
$("help").onclick = () =>
  sheet(
    "help",
    "Ski school",
    "How to race",
    "<p>Slide one thumb anywhere to steer. Lift to go straight. On a keyboard use ← and → or A and D.</p><p>Miss a gate and add 2 seconds. Link three gates for a speed boost. Trees and rocks slow you down.</p><p>Hit orange ramps to spin and boost on landing. Beat your best time to save a new blue ghost on this device.</p>",
    "Start run",
    start,
    "Back",
    () => show("menu"),
  );
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("blur", pause);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !e.repeat) {
    if (state === "pause") resume();
    else pause();
    return;
  }
  if (state === "menu" && e.key.startsWith("Arrow")) {
    if (!e.repeat) choose(index + (e.key === "ArrowLeft" ? -1 : 1));
    return;
  }
  if (state === "menu" && e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    start();
    return;
  }
  if (state !== "run") return;
  if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(e.code)) {
    keys.add(e.code);
    e.preventDefault();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
const canvas = $("slope");
canvas.onpointerdown = (e) => {
  if (state !== "run" || pointer) return;
  canvas.setPointerCapture(e.pointerId);
  pointer = { id: e.pointerId, x: e.clientX, target: p.x };
  p.target = p.x;
};
canvas.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId) return;
  const dx = ((e.clientX - pointer.x) * 34) / Math.min(innerWidth, 610);
  p.target = clamp(pointer.target + dx, -10.65, 10.65);
};
canvas.onlostpointercapture =
  canvas.onpointerup =
  canvas.onpointercancel =
    (e) => {
      if (pointer?.id === e.pointerId) {
        pointer = null;
        p.target = p.x;
      }
    };
function say(message, seconds = 0.86) {
  $("call").textContent = message;
  noticeUntil = elapsed + seconds;
}
function hud() {
  $("timer").textContent = time(elapsed + penalties);
  $("gates").textContent = hits + " / " + route.gates.length + " gates";
  $("bar").style.transform = "scaleX(" + Math.min(1, p.s / route.finish) + ")";
  $("speed").textContent = Math.round(p.speed * 3.6) + " km/h";
  $("distance").textContent = Math.ceil(route.finish - p.s) + " m";
  const next = route.gates[gate];
  const offset = next ? next.x - p.x : 0;
  const turn =
    next &&
    Math.abs(offset) > route.r.width &&
    Math.abs(offset) > ((next.s - p.s + 5) * 0.51 * innerWidth) / innerHeight;
  $("guide").textContent = turn ? (offset < 0 ? "◀" : "▶") : "";
  $("guide").style.left = offset < 0 ? "3%" : "auto";
  $("guide").style.right = offset < 0 ? "auto" : "3%";
  if (elapsed > noticeUntil) $("call").textContent = "";
  $("tip").textContent =
    elapsed < 3.1
      ? matchMedia("(pointer: coarse)").matches
        ? "↔ Slide to steer"
        : "↔ Drag or use arrow keys"
      : p.boost > 0
        ? "Speed boost!"
        : "";
}
function finish() {
  effect("finish");
  const score = elapsed + penalties,
    improved = !best || score < best.score;
  let stored = true;
  if (improved) {
    best = { score, samples };
    try {
      localStorage.setItem(key(), JSON.stringify(best));
    } catch {
      stored = false;
    }
  }
  const medal =
    hits === gate ? "Gold" : hits >= gate * 0.8 ? "Silver" : "Bronze";
  sheet(
    "finish",
    route.r.name + " · " + medal,
    improved ? "New best!" : "Finish!",
    "<strong>" +
      time(score) +
      "</strong><p>" +
      time(elapsed) +
      " downhill + " +
      penalties +
      " s penalties</p><p>" +
      hits +
      " / " +
      gate +
      " gates · " +
      jumps +
      " jumps</p>" +
      (stored
        ? "<p>Personal best " + time(best.score) + "</p>"
        : "<p>Storage unavailable. Ghost lasts until you leave this course.</p>"),
    "Race ghost",
    start,
    "Next · " + routes[(index + 1) % 3].name,
    () => choose(index + 1),
  );
}
function step(dt) {
  elapsed += dt;
  const direction =
    Number(keys.has("ArrowRight") || keys.has("KeyD")) -
    Number(keys.has("ArrowLeft") || keys.has("KeyA"));
  const target = direction
    ? direction * 11.4
    : clamp((p.target - p.x) * 10, -13, 13);
  p.v += (target - p.v) * (1 - Math.exp(-dt * 13));
  p.x = clamp(p.x + dt * p.v, -10.65, 10.65);
  if (!pointer) p.target = p.x;
  p.lean += (p.v / 13 - p.lean) * (1 - Math.exp(-dt * 10));
  p.hit = Math.max(0, p.hit - dt);
  p.boost = Math.max(0, p.boost - dt);
  const cruise =
    17.5 + index * 2.15 + (p.boost > 0 ? 5 : 0) - Math.abs(p.v) * 0.13;
  p.speed += (cruise - p.speed) * (1 - Math.exp(-dt * 0.96));
  const prev = p.s;
  p.s += p.speed * dt;
  if (p.air > 0) {
    p.air = Math.max(0, p.air - dt);
    p.y = 1.1 * p.air + 5.9 * p.air * (1 - p.air);
    p.spin = 1 - p.air * p.air * (3 - 2 * p.air);
    if (!p.air) {
      p.spin = 0;
      p.boost = 1.4;
      say("360° landed!");
    }
  } else {
    for (const b of route.bumps) {
      if (b.s < p.s - 1 || b.s > p.s + 5 || Math.abs(p.x - b.x) > 2.38)
        continue;
      if (prev < b.s && p.s >= b.s) {
        p.air = 1;
        jumps++;
        effect("jump");
        p.y = 1.1;
      } else if (p.s < b.s) p.y = 1.1 * (1 - (b.s - p.s) / 5);
    }
    if (!p.air) p.y = Math.max(0, p.y - dt * 3);
  }
  const g = route.gates[gate];
  if (g && p.s >= g.s) {
    gate++;
    if (Math.abs(p.x - g.x) <= route.r.width) {
      chain++;
      hits++;
      effect("gate");
      if (chain % 3 === 0) {
        p.boost = 1.8;
        say(chain + " in a row!");
      } else say(chain === 1 ? "Clean!" : "×" + chain, 0.54);
    } else {
      penalties += 2;
      chain = 0;
      effect("miss");
      say("Miss +2 s");
    }
  }
  for (const h of route.hazards) {
    if (
      !h.hit &&
      p.hit <= 0 &&
      Math.abs(h.s - p.s) < 0.9 &&
      Math.abs(h.x - p.x) < (h.tree ? 0.86 : 1.28) &&
      p.y < 1.1
    ) {
      h.hit = true;
      p.hit = 0.56;
      p.speed *= 0.36;
      p.boost = 0;
      chain = 0;
      effect("crash");
      say("Ouch!");
    }
  }
  // Store 20 poses per second independently of the display refresh rate.
  if (samples.length <= elapsed * 20)
    samples.push(
      [p.x, p.s, p.y, p.lean, p.spin].map((v) => Math.round(v * 100) / 100),
    );
  if (p.s >= route.finish) finish();
}
function ghost() {
  if (!best || state !== "run") return null;
  const n = elapsed * 20,
    i = Math.floor(n),
    a = best.samples[i],
    b = best.samples[i + 1];
  if (
    !a ||
    !b ||
    (Math.abs(a[0] - p.x) < 0.55 && Math.abs(a[1] - p.s) < 1.4) ||
    a[1] < p.s - 4
  )
    return null;
  return a.map((v, k) => v + (b[k] - v) * (n - i));
}
let last = 0;
function tick(now) {
  // Lower the frame rate when the slope is idle.
  if (state !== "run" && now - last < (state === "menu" ? 40 : 120)) {
    requestAnimationFrame(tick);
    return;
  }
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  if (state === "run") {
    for (let t = dt; t > 0 && state === "run"; t -= 1 / 120)
      step(Math.min(t, 1 / 120));
    hud();
  }
  world.draw(
    p,
    state === "menu" || state === "help",
    state === "pause" ? 0 : dt,
    ghost(),
  );
  requestAnimationFrame(tick);
}
try {
  world = await createWorld();
  choose(0);
  $("loading").hidden = true;
  requestAnimationFrame(tick);
} catch (e) {
  $("loading").textContent =
    "The slope could not load. Try a browser with WebGL 2 enabled.";
  console.error(e);
}
