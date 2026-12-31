import { createStation } from "./station.js?v=2";
import { campaign } from "./campaign.js?v=2";
const stops = campaign.map((level) => level.name);
import { drawActor, gun, supply, glow2 } from "./art.js?v=2";
import { enable, fx } from "./fx.js?v=2";

const $ = (id) => document.getElementById(id);
const canvas = $("action"),
  ctx = canvas.getContext("2d", { alpha: true });
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (a, b = 0, c = 1) => Math.min(c, Math.max(b, a));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const tau = 2 * Math.PI;
const storage = "dead-rail.v1.";
function read(key) {
  try {
    return +localStorage.getItem(storage + key) || 0;
  } catch {
    return 0;
  }
}
function save(key, v) {
  try {
    localStorage.setItem(storage + key, v);
  } catch {}
}
let sound = !read("mute"),
  best = read("best");
function sfx(name) {
  if (sound) fx(name);
}
function audioLabel() {
  $("audio")
    .querySelector("use")
    .setAttribute("href", sound ? "#speaker" : "#silent");
  $("audio").setAttribute(
    "aria-label",
    sound ? "Mute sounds" : "Enable sounds",
  );
}
audioLabel();
$("audio").onclick = () => {
  sound = !sound;
  save("mute", +!sound);
  audioLabel();
  if (sound) {
    enable();
    sfx("hit");
  }
};
const art = async () => {
  await Promise.all(
    ["20px Rail", "20px Signs"].map((font) => document.fonts.load(font)),
  );
};
let station,
  W,
  H,
  wide,
  dpr,
  mode = "menu",
  stage = 0,
  clock = 0,
  elapsed = 0,
  run,
  checkpoint,
  phase,
  beat,
  s,
  travel,
  events,
  actors,
  items,
  particles = [],
  popups = [],
  pending,
  tipTime;
let kick = 0,
  reload = 0,
  damage = 0,
  shootTime = 0,
  shake = 0,
  aimX,
  aimY,
  gunX = 0,
  gunY = 0;
const capacity = 8,
  reloadTime = 0.69;
const colors = {
  cream: "#ffefd4",
  gold: "#ffd052",
  red: "#ff4637",
  mint: "#71f6c6",
};
const checkpointKey = "dead-rail.campaign.2";
let wave,
  walkStart = 0,
  orbs = [],
  dodgeTime = 0,
  direction = 0,
  offset = 0;
const fingers = new Map();
function readCheckpoint() {
  try {
    const data = JSON.parse(localStorage.getItem(checkpointKey));
    if (
      !data ||
      !Number.isInteger(data.stage) ||
      !campaign[data.stage] ||
      data.stage === 0
    )
      return null;
    if (
      [
        "score",
        "kills",
        "combo",
        "max",
        "shots",
        "hits",
        "heads",
        "health",
        "power",
        "dodges",
      ].some((k) => !Number.isSafeInteger(data.run[k]) || data.run[k] < 0)
    )
      return null;
    return data;
  } catch {
    return null;
  }
}
function saveCheckpoint(value) {
  try {
    if (value) localStorage.setItem(checkpointKey, JSON.stringify(value));
    else localStorage.removeItem(checkpointKey);
  } catch {}
}
// Short service passages between the third and fourth encounters.
// Each gate accepts corrections until it reaches the camera.
let gateIndex = 0,
  chosen = 0;
const passages = [
  [],
  [-1, 1, -1],
  [1, -1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [-1, 1, 1],
  [1, 1, -1],
];
function sectionStart() {
  return beat * 10 + (beat >= 3 ? passages[stage].length * 9 : 0);
}
function barrierTime() {
  return 2.25 - stage * 0.1;
}
function gateDirection() {
  return passages[stage][gateIndex];
}
function announceGate() {
  chosen = 0;
  direction = 0;
  dodgeTime = 0;
  $("route").textContent = "DODGE   " + (gateIndex + 1) + " / 3";
  tip(gateDirection() < 0 ? "«  Swipe left" : "Swipe right  »", barrierTime());
  sfx("alert");
}
function sprint() {
  const duration = barrierTime();
  const f = clamp(elapsed / duration);
  travel = f;
  s = mix(walkStart, sectionStart(), (gateIndex + f) / 3);
  if (f < 1) return;
  if (chosen === gateDirection()) {
    run.dodges++;
    run.score += 250;
    label(W / 2, H * 0.35, "CLEAR +250", colors.mint);
    sfx("kit");
    updateUI();
  } else {
    dodgeTime = 0;
    hurt();
    if (mode !== "run") return;
  }
  elapsed = 0;
  if (++gateIndex === 3) {
    chosen = 0;
    direction = 0;
    dodgeTime = 0;
    encounter();
  } else announceGate();
}
function barrier() {
  const dir = gateDirection();
  const scale = station.focal / (10.2 - 9.62 * travel);
  const edge = W / 2 - offset * scale;
  const top = H * 0.415 - 0.64 * scale;
  const length = 3.6 * scale;
  const height = 2.28 * scale;
  ctx.save();
  ctx.translate(edge, top);
  ctx.scale(-dir, 1);
  ctx.fillStyle = "#101626";
  ctx.fillRect(-0.14 * scale, 0, length, height);
  ctx.fillStyle = "#344457";
  for (let i = 0; i < 8; i++)
    ctx.fillRect(0, (0.06 + i * 0.27) * scale, length, 0.21 * scale);
  ctx.fillStyle = "#ffb629";
  ctx.fillRect(0, 0.69 * scale, length, 0.61 * scale);
  ctx.fillStyle = "#171821";
  for (let i = 0; i < 9; i++) {
    const x = (i * 0.47 + 0.23) * scale;
    ctx.beginPath();
    ctx.moveTo(x, 0.69 * scale);
    ctx.lineTo(x + 0.24 * scale, 0.69 * scale);
    ctx.lineTo(x, 1.3 * scale);
    ctx.lineTo(x - 0.24 * scale, 1.3 * scale);
    ctx.fill();
  }
  ctx.fillStyle = colors.red;
  ctx.fillRect(-0.115 * scale, 0, 0.065 * scale, height);
  for (let i = 0; i < 4; i++) {
    const x = scale * (i * 0.7 + 0.17);
    glow2(ctx, x, 0, scale * 0.46, "#ff3311");
    ctx.fillStyle = "#fff1bc";
    ctx.fillRect(x - scale * 0.07, -0.04 * scale, 0.14 * scale, 0.1 * scale);
  }
  ctx.restore();
  const x = W * (0.5 + dir * 0.24),
    y = H * 0.42;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  glow2(ctx, 0, 0, 64, "#058e7a");
  ctx.lineWidth = 7;
  ctx.lineJoin = "miter";
  ctx.lineCap = "square";
  ctx.strokeStyle = chosen === dir ? "#fff" : "#7affd6";
  for (const i of [-16, 4]) {
    ctx.beginPath();
    ctx.moveTo(i, -17);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i, 17);
    ctx.stroke();
  }
  ctx.restore();
}
function dodge(dir) {
  if (phase === "sprint" && mode === "run") {
    chosen = dir;
    tip(
      chosen === gateDirection()
        ? "Hold the line"
        : gateDirection() < 0
          ? "« Swipe left"
          : "Swipe right »",
      barrierTime() - elapsed,
    );
    sfx("slide");
    return;
  }
  if (mode !== "run" || dodgeTime > 0) return;
  direction = dir;
  dodgeTime = 1.08;
  sfx("slide");
}
function escapeHit() {
  if (dodgeTime < 0.51) return false;
  run.dodges++;
  run.score += 75;
  label(W * 0.5, H * 0.33, "DODGED +75", colors.mint);
  sfx("crit");
  updateUI();
  return true;
}
function laneX(lane, d) {
  return (
    lane *
    Math.min(
      stage === 1 ? 1.06 : 1.55,
      ((0.22 + 0.07 * clamp(d - 3)) * d * W) / station.focal,
    )
  );
}
function launch(a) {
  orbs.push({
    lane: a.lane,
    d: a.d,
    age: 0,
    duration: stage === 6 ? 1.38 : 1.68,
  });
  sfx("spit");
}
function moveEnemy(a, dt) {
  const t = a.time,
    side = a.entry || 1;
  const prev = a.lane;
  a.lift = 0;
  a.crouch = 0;
  const turn = ease(clamp((t - 0.24) / 1.52));
  switch (a.move) {
    case "cross":
      a.lane = side * (1 - 1.82 * turn);
      break;
    case "weave":
      a.lane = 0.87 * side * Math.cos(t * 2.85);
      break;
    case "flank":
      a.lane =
        side * (1.55 - 1.45 * ease(clamp(t / 1.26)) + 0.34 * Math.sin(t * 2));
      break;
    case "drop":
      a.lift = 2 * (1 - clamp(t / 0.74) ** 2);
      a.crouch = 0.38 * Math.sin(Math.PI * clamp((t - 0.74) / 0.46));
      break;
    case "jump": {
      const f = clamp((t - 0.38) / 1.02);
      a.lift = 0.93 * 4 * f * (1 - f);
      a.lane = side * (0.91 - 1.44 * ease(f));
      a.crouch =
        0.32 * Math.sin(Math.PI * clamp(t / 0.38)) +
        0.26 * Math.sin(Math.PI * clamp((t - 1.4) / 0.47));
      break;
    }
    case "hide":
      a.crouch = 0.41 * Math.sin(Math.PI * clamp((t - 0.26) / 1.42));
      a.lane = side * Math.cos(t * 2.12) * 0.84;
      break;
    case "charge":
      a.lane = a.entry * (1 - 0.82 * ease(clamp((t - 0.58) / 1.1)));
      a.crouch = t < 0.63 ? 0.2 : 0;
      break;
    default:
      a.lane = a.entry + 0.065 * Math.sin(t * 2.5 + a.seed);
  }
  a.bank = mix(
    a.bank,
    clamp((a.lane - prev) / dt, -1, 1) * 0.26,
    clamp(dt * 9),
  );
}
function moveCamera() {
  const start = sectionStart();
  const f = clamp(elapsed / wave.duration);
  const easeIn = ease(f);
  const curve = wave.path;
  let progress = 7 * easeIn;
  if (curve === "retreat") progress = 9 * easeIn - 3.1 * Math.sin(f * Math.PI);
  if (curve === "rush") progress = 9 * (1 - (1 - f) ** 2);
  if (curve === "creep") progress = 4 * easeIn;
  if (curve === "duel")
    progress = 2.3 * ease(clamp(elapsed / 2)) + 0.83 * Math.sin(elapsed * 1.35);
  if (curve === "push")
    progress = 4 * ease(clamp(f * 3)) + 4 * ease(clamp((f - 0.52) * 2.1));
  s = start + progress;
}
const fallback = (e) => {
  $("play").querySelector("span").textContent = "Unavailable";
  $("record").textContent = "Enable WebGL 2 and reload to play";
  console.error(e);
};
function resize() {
  W = innerWidth;
  H = innerHeight;
  wide = W / H >= 0.8;
  dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2350000 / (W * H)));
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  station.resize(W, H);
  gunX = W * 0.72;
  gunY = H;
  aimX = 0.5 * W;
  aimY = 0.5 * H;
}
function show(next) {
  mode = next;
  fingers.clear();
  $("panel").hidden = next === "run" || next === "menu";
  $("hud").hidden = next !== "run";
  $("menu").hidden = next !== "menu";
  $("pause").hidden = next !== "run";
  $("backlink").hidden = next !== "menu";
  document.body.classList.toggle("playing", next === "run");
}
function panel(type, sub, heading, msg, action, label) {
  show(type);
  $("panel").querySelector("small").textContent = sub;
  $("heading").textContent = heading;
  $("message").innerHTML = msg;
  $("primary").textContent = label;
  $("primary").onclick = action;
  $("other").hidden = type === "help";
  $("other").onclick = title;
}
function title() {
  show("menu");
  const saved = readCheckpoint();
  $("resume").hidden = !saved;
  $("resume").textContent = "New run";
  $("play").onclick = saved ? resume : start;
  $("play").querySelector("span").textContent = saved
    ? "Continue"
    : "Start run";
  stage = 0;
  station.build(stage);
  clock = 0;
  $("record").textContent = saved
    ? "STOP " + (saved.stage + 1) + " / 7 · " + stops[saved.stage].toUpperCase()
    : best
      ? "BEST   " + String(best).padStart(6, "0")
      : "";
}
$("help").onclick = () =>
  panel(
    "help",
    "Field manual",
    "How to play",
    "<p><b>Tap an enemy to fire.</b> Swipe sideways or use ← and → to dodge red attack rings. Follow green arrows past barriers.</p><p><b>Tap the ammo to reload early.</b> Empty magazines reload automatically. Aim for heads. Visors take two hits.</p><p>Shoot barrels to blast enemies, green kits to heal and orbs to block them. Chain five kills for gold rounds. Hit gold rings to break boss shields.</p>",
    title,
    "Got it",
  );
function resume() {
  const saved = readCheckpoint();
  if (!saved) return;
  if (sound) enable();
  stage = saved.stage;
  run = saved.run;
  begin();
}
function start() {
  saveCheckpoint(null);
  if (sound) enable();
  run = {
    score: 0,
    kills: 0,
    dodges: 0,
    combo: 0,
    max: 0,
    shots: 0,
    hits: 0,
    heads: 0,
    power: 0,
    health: 5,
  };
  stage = 0;
  begin();
}
function begin() {
  checkpoint = { ...run };
  if (stage) saveCheckpoint({ stage, run: checkpoint });
  wave = null;
  orbs = [];
  offset = 0;
  direction = 0;
  dodgeTime = 0;
  walkStart = 0;
  station.build(stage);
  actors = [];
  events = [];
  items = [];
  particles = [];
  popups = [];
  run.ammo = capacity;
  kick = reload = damage = shootTime = shake = tipTime = 0;
  $("tip").textContent = "";
  $("boss").hidden = true;
  $("route").textContent = "0" + (stage + 1) + " / " + stops[stage];
  beat = 0;
  elapsed = 0;
  phase = "enter";
  s = -3;
  travel = 0;
  show("run");
  updateUI();
  sfx("go");
}
$("resume").onclick = start;
function pause() {
  if (mode !== "run") return;
  panel(
    "pause",
    stops[stage],
    "Paused",
    "Tap to shoot. Swipe sideways to dodge.<br>Tap your ammo to reload.",
    () => {
      show("run");
      last = performance.now();
    },
    "Resume",
  );
}
$("pause").onclick = pause;
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (["arrowleft", "a"].includes(e.key.toLowerCase())) dodge(-1);
  if (["arrowright", "d"].includes(e.key.toLowerCase())) dodge(1);
  if (e.key === "Escape") {
    if (mode === "pause") $("primary").click();
    else pause();
  }
  if (mode === "run" && e.key.toLowerCase() === "r") load();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("blur", pause);
function results(won) {
  if (won) saveCheckpoint(null);
  const record = run.score > best;
  if (record) {
    best = run.score;
    save("best", best);
  }
  const accuracy = run.shots ? Math.round((run.hits / run.shots) * 100) : 0;
  const rank =
    accuracy >= 90 && run.max > 10
      ? "S"
      : accuracy >= 75
        ? "A"
        : accuracy >= 55
          ? "B"
          : "C";
  panel(
    "over",
    won ? "Blackwater Transit  /  Rank " + rank : stops[stage],
    won ? "Escaped" : "Overrun",
    "<b>" +
      run.score.toLocaleString() +
      " PTS" +
      (record ? "  ·  NEW BEST" : "") +
      "</b><p>" +
      run.kills +
      " down  ·  " +
      run.heads +
      " headshots<br>" +
      accuracy +
      "% accuracy  ·  " +
      run.max +
      " best chain · " +
      run.dodges +
      " dodges</p>" +
      (won
        ? "The last train made it out."
        : "Retry this stop with full health and your score from the start of the stop."),
    won
      ? start
      : () => {
          run = { ...checkpoint, health: 5 };
          begin();
        },
    won ? "Play again" : "Retry stop",
  );
}
function updateUI() {
  $("health").innerHTML = Array.from(
    { length: 5 },
    (_, i) =>
      "<svg " +
      (i >= run.health ? 'class="empty"' : "") +
      ' viewBox="0 0 28 24"><use href="#heart"/></svg>',
  ).join("");
  $("health").setAttribute("aria-label", run.health + " lives");
  $("score").textContent = String(run.score).padStart(6, "0");
  $("combo").textContent = run.combo > 1 ? run.combo + "× CHAIN" : "";
  $("ammo").innerHTML = Array.from(
    { length: capacity },
    (_, i) => "<i" + (i >= run.ammo ? ' class="used"' : "") + "></i>",
  ).join("");
  $("mag").textContent = reload
    ? "Loading…"
    : run.power
      ? "Gold ×" + run.power
      : "Reload";
  $("reload").setAttribute(
    "aria-label",
    "Reload, " + run.ammo + " rounds left",
  );
  const boss = actors.find((a) => a.kind === "chief");
  if (boss) {
    $("boss").hidden = boss.dead > 0;
    $("boss").querySelector("i").style.transform =
      "scaleX(" + clamp(boss.hp / boss.total) + ")";
  }
}
function tip(text, seconds = 1.8) {
  $("tip").textContent = text;
  tipTime = seconds;
}
function load() {
  if (mode !== "run" || reload || run.ammo === capacity) return;
  reload = reloadTime;
  updateUI();
  sfx("reload");
}
$("reload").onpointerdown = (e) => {
  e.preventDefault();
  load();
};
$("reload").onclick = load;
function encounter() {
  phase = "wave";
  elapsed = 0;
  wave = campaign[stage].waves[beat];
  events = wave.entries.slice();
  $("route").textContent =
    stage +
    1 +
    "/7  ·  " +
    stops[stage] +
    "  ·  " +
    (beat + 1) +
    "/" +
    campaign[stage].waves.length;
  if (wave.hint) tip(wave.hint, 3);
  if (wave.prop)
    items.push({
      kind: wave.prop,
      d: 4.7,
      lane: wave.prop === "kit" ? 0.86 : 0,
    });
}
function spawn({ kind, lane, move = "walk" }) {
  const boss = kind === "chief";
  const a = {
    kind,
    lane,
    entry: lane,
    move,
    bank: 0,
    lift: 0,
    crouch: 0,
    total: boss ? campaign[stage].seals * 4 : 0,
    d: boss ? 8.5 : 7.7 + Math.random() * 0.9,
    time: 0,
    seed: Math.random() * 5,
    hp: boss
      ? campaign[stage].seals * 4
      : kind === "guard"
        ? 4
        : kind === "rush"
          ? 2
          : 3,
    armor: kind === "guard",
    dead: 0,
    hurt: 0,
    warning: 0,
    cool: 0,
    cycle: 0,
    speed: kind === "rush" ? 2.85 : kind === "guard" ? 1.29 : 1.55,
  };
  actors.push(a);
  if (boss) {
    $("boss").querySelector("span").textContent = campaign[stage].boss;
    sfx("boom");
    updateUI();
  }
}
function changeBeat() {
  if (++beat === campaign[stage].waves.length) {
    if (stage === campaign.length - 1) {
      run.score += run.health * 500;
      results(true);
      return;
    }
    run.score += 1000;
    saveCheckpoint({
      stage: stage + 1,
      run: { ...run, health: Math.min(5, run.health + 1) },
    });
    panel(
      "stop",
      "Stop 0" + (stage + 1) + " clear",
      "All aboard",
      "<b>+1,000 PTS   ·   " +
        (run.health < 5 ? "+1 LIFE" : "FULL HEALTH") +
        "</b><p>" +
        run.kills +
        " down   ·   " +
        run.score.toLocaleString() +
        " points</p>Next stop — " +
        stops[stage + 1],
      () => {
        stage++;
        run.health = Math.min(5, run.health + 1);
        begin();
      },
      "Next stop",
    );
    return;
  }
  events = [];
  items = [];
  elapsed = 0;
  walkStart = s;
  if (beat === 3 && passages[stage].length) {
    phase = "sprint";
    gateIndex = 0;
    travel = 0;
    announceGate();
  } else phase = "walk";
}
function hurt(a) {
  if (escapeHit() || damage > 0.15) return;
  damage = 0.48;
  shake = 0.27;
  run.health--;
  run.combo = 0;
  sfx("hurt");
  updateUI();
  if (run.health <= 0) {
    results(false);
    return;
  }
}
function enemyStep(a, dt) {
  if (a.dead) {
    a.dead += dt;
    return;
  }
  a.time += dt;
  a.hurt = Math.max(0, a.hurt - dt);
  a.cool = Math.max(0, a.cool - dt);
  const boss = a.kind === "chief",
    spit = a.kind === "spitter";
  if (!boss && !a.warning) moveEnemy(a, dt);
  if (a.warning > 0) {
    a.warning = Math.max(0, a.warning - dt);
    if (!a.warning) {
      if (spit) launch(a);
      else hurt(a);
      a.cycle++;
      a.cool = boss ? 0.6 : spit ? 1.2 : 0.43;
      if (!boss && !spit) a.d = 4.78;
    }
  } else if (!a.cool) {
    const limit = boss ? 5.4 : spit ? 5.8 : 2.55;
    let speed = a.speed * (a.hurt && !boss ? 0.34 : 1);
    if (a.move === "charge") speed *= a.time < 0.63 ? 0.21 : 2.38;
    if (a.move === "hide") speed *= a.crouch > 0.1 ? 0.52 : 1.42;
    if (a.move === "jump" && a.lift > 0) speed *= 1.24;
    a.d = Math.max(limit, a.d - dt * speed);
    if (a.d <= limit) {
      a.warnLength = boss
        ? a.hp <= 8
          ? 1.26
          : 1.78
        : spit
          ? 0.58
          : a.kind === "rush"
            ? 0.82
            : 1.05;
      a.warning = a.warnLength;
      sfx("alert");
    }
  }
  if (boss) {
    a.lane =
      (stage === 2 ? 0.35 : stage === 4 ? 0.72 : 0.58) *
      Math.sin(a.time * (stage === 2 ? 1.65 : 2.1));
    if (stage === 4) a.lift = 0.28 + 0.23 * Math.sin(tau * a.time * 0.52);
    if (stage === 2 && a.warning)
      a.crouch = 0.32 * Math.sin((Math.PI * a.warning) / a.warnLength);
  }
}
function step(dt) {
  clock += dt;
  elapsed += dt;
  dodgeTime = Math.max(0, dodgeTime - dt);
  const dash = direction * Math.sin(Math.PI * clamp((1.08 - dodgeTime) / 0.75));
  const path = wave?.path;
  const strafe = path === "bend" ? 0.46 : path === "duel" ? 0.24 : 0.12;
  const targetOffset =
    (reduced ? 0.3 : 1) *
    (dash * 0.71 + (phase === "wave" ? strafe * Math.sin(elapsed * 1.39) : 0));
  offset = mix(
    offset,
    phase === "sprint" ? chosen * (reduced ? 0.42 : 0.93) : targetOffset,
    1 - Math.exp(-dt * 17),
  );
  $("dash").style.setProperty("--fill", 100 * (1 - dodgeTime / 1.08) + "%");
  $("dash").classList.toggle("ready", !dodgeTime);
  $("dash").classList.toggle("evade", dodgeTime >= 0.51);
  kick = Math.max(0, kick - dt * 6.6);
  damage = Math.max(0, damage - dt);
  shake = Math.max(0, shake - dt);
  shootTime = Math.max(0, shootTime - dt);
  if (tipTime > 0 && (tipTime -= dt) <= 0) $("tip").textContent = "";
  if (reload > 0) {
    reload = Math.max(0, reload - dt);
    if (!reload) {
      run.ammo = capacity;
      updateUI();
    }
  }
  $("reload").lastElementChild.style.transform =
    "scaleX(" + (reload ? 1 - reload / reloadTime : 0) + ")";
  if (phase === "sprint") {
    sprint();
  } else if (phase === "wave") {
    moveCamera();
    for (const orb of orbs) {
      orb.age += dt;
      if (orb.age >= orb.duration) {
        hurt();
        if (mode !== "run") return;
      }
    }
    orbs = orbs.filter((orb) => orb.age < orb.duration);
    while (events.length && events[0].time <= elapsed) spawn(events.shift());
    for (const a of actors) {
      enemyStep(a, dt);
      if (mode !== "run") return;
    }
    actors = actors.filter((a) => a.dead < 0.46);
    if (!events.length && !actors.length && !orbs.length) {
      phase = "clear";
      elapsed = 0;
    }
  } else if (phase === "clear") {
    if (elapsed > 0.67) changeBeat();
  } else {
    travel = clamp(elapsed / (phase === "enter" ? 1.8 : 1.19));
    s =
      phase === "enter"
        ? mix(-3, 0, ease(travel))
        : mix(walkStart, sectionStart(), ease(travel));
    if (travel === 1) encounter();
  }
  for (const p of particles) {
    p.x += p.dx * dt;
    p.y += p.dy * dt;
    p.dy += 890 * dt;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);
  for (const p of popups) {
    p.y -= 55 * dt;
    p.life -= dt;
  }
  popups = popups.filter((p) => p.life > 0);
}
function burst(x, y, n, color, power = 1) {
  for (let i = 0; i < n; i++) {
    let ang = Math.random() * tau,
      v = (90 + Math.random() * 330) * power;
    particles.push({
      x,
      y,
      dx: v * Math.sin(ang),
      dy: v * Math.cos(ang) - 135,
      life: 0.16 + Math.random() * 0.26,
      color: i % 4 ? color : colors.cream,
      r: 1 + Math.random() * 3,
    });
  }
}
function label(x, y, text, color = colors.gold) {
  popups.push({
    x: clamp(x, 68, W - 68),
    y: Math.max(wide ? 64 : 108, y),
    text,
    color,
    life: 0.74,
  });
}
function hit(a, amount, head = false, weak = false) {
  const q = a.pose;
  a.hp -= amount;
  a.hurt = 0.19;
  if (a.hp <= 0) {
    a.dead = 0.001;
    run.kills++;
    run.combo++;
    if (head) run.heads++;
    run.max = Math.max(run.max, run.combo);
    const points =
      (a.kind === "chief" ? 5000 : head ? 250 : 125) +
      Math.min(10, run.combo - 1) * 25;
    run.score += points;
    label(q.cx, q.cy - 38, (head ? "HEAD  " : "") + "+" + points);
    burst(q.cx, q.cy, 23, "#f85e32", 0.88);
    if (run.combo % 5 === 0) {
      run.power = 3;
      tip("Three gold rounds", 1.45);
    }
  } else if (a.kind === "chief" && weak) {
    a.warning = 0;
    a.cycle++;
    a.cool = 0.76;
    if (stage === 4 || (stage === 6 && a.hp <= 12)) launch(a);
    if ((a.total - a.hp) % 8 === 0) {
      a.d = 7.15;
      events.push({
        time: elapsed + 0.18,
        lane: a.hp === 8 ? 1 : -1,
        move: "jump",
        kind: "rush",
      });
      if (stage === 6 && a.hp === 12)
        events.push({ time: elapsed + 0.8, lane: -1, kind: "porter" });
    }
    label(q.weakX, q.weakY - 24, "BREAK!", colors.mint);
    shake = 0.13;
  }
  updateUI();
}
function targetAt(x, y) {
  const picks = [];
  for (const orb of orbs) {
    if (
      orb.pose &&
      Math.hypot(x - orb.pose.x, y - orb.pose.y) < orb.pose.radius + 12
    )
      picks.push({ orb, priority: -8 });
  }
  for (const a of actors) {
    if (!a.pose || a.dead) continue;
    const { cx, cy, u, bx, by, weakX, weakY } = a.pose;
    const weak =
      a.kind === "chief" &&
      a.warning > 0 &&
      Math.hypot(x - weakX, y - weakY) <= Math.max(28, u * 30);
    const head = Math.hypot(x - cx, y - cy) <= Math.max(23, u * 39);
    const body =
      Math.abs(x - bx) <= Math.max(24, 56 * u) &&
      y > by - 57 * u &&
      y < by + 151 * u;
    if (head || body || weak)
      picks.push({
        a,
        head,
        weak,
        priority: weak ? -10 : a.kind === "chief" ? 20 : head ? a.d - 1 : a.d,
      });
  }
  for (const item of items) {
    if (!item.pose) continue;
    const { cx, cy, u } = item.pose;
    if (
      Math.abs(x - cx) < Math.max(24, u * 48) &&
      Math.abs(y - cy) < Math.max(24, u * 62)
    )
      picks.push({ item, priority: item.d - 0.35 });
  }
  return picks.sort((a, b) => a.priority - b.priority)[0];
}
function shoot(x, y, contact) {
  if (mode !== "run" || shootTime > 0 || reload || !run.ammo) return;
  if (phase !== "wave" && !(phase === "clear" && items.length)) return;
  run.shots++;
  run.ammo--;
  kick = 1;
  shootTime = 0.105;
  aimX = x;
  aimY = y;
  const power = run.power > 0;
  if (power) run.power--;
  sfx("bang");
  // Credit a short tap at contact time, even if the runner has moved
  // before the finger lifts. Don't revive a spent seal or projectile.
  const prior = contact?.target;
  const valid =
    prior &&
    clock - contact.time < 0.21 &&
    ((prior.a &&
      actors.includes(prior.a) &&
      !prior.a.dead &&
      (!prior.weak || prior.a.warning)) ||
      orbs.includes(prior.orb) ||
      items.includes(prior.item));
  const pick = valid ? prior : targetAt(x, y);
  pending = { x, y, hit: !!pick, power };
  if (pick) {
    run.hits++;
    if (pick.orb) {
      orbs.splice(orbs.indexOf(pick.orb), 1);
      run.score += 100;
      burst(x, y, 18, colors.mint);
      label(x, y, "BLOCK +100", colors.mint);
      sfx("crit");
    } else if (pick.item) {
      const i = pick.item;
      items.splice(items.indexOf(i), 1);
      if (i.kind === "kit") {
        const full = run.health >= 5;
        if (full) run.score += 300;
        else run.health++;
        label(x, y, full ? "+300" : "+1 LIFE", colors.mint);
        sfx("kit");
        burst(x, y, 16, colors.mint);
      } else {
        sfx("boom");
        shake = 0.21;
        burst(x, y, 64, "#ff7323", 1.65);
        for (const a of actors)
          if (a.pose && !a.dead && Math.abs(a.d - i.d) < 4.2) hit(a, 6);
      }
    } else {
      const { a, head, weak } = pick;
      burst(x, y, weak || head ? 14 : 7, head ? colors.gold : "#66c9ca", 0.58);
      sfx(head || weak ? "crit" : "hit");
      if (a.kind === "chief") {
        if (weak) hit(a, 4, false, true);
        else {
          // A seal blocks ordinary rounds, even if a gold round is loaded.
          label(x, y - 30, "SHIELDED", colors.mint);
          tip("Shoot the gold ring", 1);
        }
      } else if (head && a.armor && !power) {
        a.armor = false;
        a.hurt = 0.17;
        label(x, y - 38, "VISOR OFF", colors.mint);
      } else hit(a, head || power ? 6 : 1, head);
    }
  } else {
    run.combo = 0;
    burst(x, y, 6, "#ffd486", 0.38);
  }
  if (!run.ammo) load();
  updateUI();
}
// A swipe never spends a round. Fire mouse shots on press and touch
// shots on release, using the original contact point for thumb accuracy.
canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || mode !== "run") return;
  e.preventDefault();
  if (e.pointerType === "mouse") {
    shoot(e.clientX, e.clientY);
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY,
    time: clock,
    target: targetAt(e.clientX, e.clientY),
  });
});
function swipe(e) {
  const pt = fingers.get(e.pointerId);
  if (!pt) return;
  const dx = e.clientX - pt.x;
  if (
    Math.abs(dx) > clamp(W * 0.085, 29, 53) &&
    Math.abs(dx) > Math.abs(e.clientY - pt.y)
  ) {
    fingers.delete(e.pointerId);
    dodge(Math.sign(dx));
  }
}
canvas.onpointermove = swipe;
canvas.onpointerup = (e) => {
  swipe(e);
  const pt = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  if (pt) shoot(pt.x, pt.y, pt);
};
canvas.onpointercancel = canvas.onlostpointercapture = (e) =>
  fingers.delete(e.pointerId);
for (const [id, dir] of [
  ["left", -1],
  ["right", 1],
])
  $(id).onclick = () => dodge(dir);
function text(str, x, y, size, color = colors.cream, face = "Signs") {
  ctx.font = size + "px " + face + ", sans-serif";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#030813cd";
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function motes(t, n) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 1; i <= n; i++) {
    const y = H * (1 - ((i * 0.628 + t * (0.04 + 0.014 * (i % 4))) % 1));
    const x = W * ((i * 0.471 + t * 0.01) % 1) + 14 * Math.cos(i + t * 2);
    ctx.globalAlpha = 0.54 + 0.35 * Math.sin(3 * t + i);
    ctx.fillStyle = i % 4 ? "#f65020" : "#96cfc1";
    ctx.fillRect(x, y, 1 + (i % 3), 2 + (i % 4));
    if (i % 5 === 0) glow2(ctx, x, y, 10, "#ec5318");
  }
  ctx.restore();
}
function menuFrame() {
  const t = reduced ? 0 : clock;
  station.render(2.42 + 0.38 * Math.sin(t * 0.51), t, -0.36, 0, -0.077);
  ctx.clearRect(0, 0, W, H);
  const u = wide ? Math.min(H / 212, W / 295) : Math.min(H / 206, W / 115);
  const x = W * (wide ? 0.713 : 0.527);
  const y = wide ? H * 0.16 : Math.max(H * 0.414, Math.min(295, H * 0.445));
  ctx.save();
  ctx.translate(x, y);
  glow2(ctx, 33 * u, 49 * u, 102 * u, "#fb2618");
  ctx.scale(u, u);
  ctx.rotate(0.086 + Math.sin(t * 0.8) * 0.026);
  drawActor(ctx, "porter", t * 0.35, { title: true, run: 0.21 });
  ctx.restore();
  motes(t, 74);
}
function groundShadow(x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.2);
  glow2(ctx, 0, 0, r, "#020613");
  ctx.restore();
}
function ring(x, y, r, f, warning) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#0009";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, tau);
  ctx.stroke();
  ctx.strokeStyle = warning ? colors.red : colors.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r, -tau / 4, tau * (f - 0.25));
  ctx.stroke();
  if (!warning) {
    ctx.fillStyle = "#ffae1a52";
    ctx.fill();
    ctx.fillStyle = colors.cream;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, tau);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(tau / 4);
      ctx.fillRect(-1, r - 4, 2, 10);
    }
  } else text("!", 0, 1, 25, colors.red, "Rail");
  ctx.restore();
}
function actor(a) {
  const boss = a.kind === "chief",
    t = a.time + a.seed;
  const x = laneX(a.lane, a.d);
  const foot = station.project(x, s + a.d);
  const h = boss ? 2.94 : a.kind === "guard" ? 2.18 : 1.98;
  // Keep weak spots below the HUD in both orientations.
  const cap = boss
    ? (foot.y - (wide ? Math.max(57, H * 0.165) : Math.max(132, H * 0.15))) /
      274
    : W / 143;
  const u = Math.min(
    boss ? Math.min(cap, W / 210) : cap,
    (foot.unit * h) / 274,
  );
  const lunge = a.warning ? Math.pow(1 - a.warning / a.warnLength, 3) : 0;
  const hurt = a.hurt / 0.19;
  const fade = clamp(a.dead / 0.46);
  const rise = Math.min(
    foot.unit * a.lift,
    Math.max(0, foot.y - 250 * u - (wide ? 55 : 114)),
  );
  const cy =
    foot.y -
    rise +
    u * 137 * a.crouch -
    u * (233 - lunge * 23 + hurt * 8) +
    Math.max(0, 1 - a.time / 0.32) * u * 40;
  const baseX = clamp(
    foot.x + (a.kind === "rush" ? 9 : 4) * u * Math.sin(t * 4),
    Math.max(31, 35 * u),
    W - Math.max(31, 35 * u),
  );
  const speed = a.warning ? 0.25 : 0.92;
  const bend =
    a.bank -
    0.1 +
    0.125 * Math.sin(t * (a.kind === "rush" ? 9 : 5.7)) * speed +
    0.29 * lunge -
    0.44 * hurt;
  const swing = u * (127 * Math.sin(bend) - 5);
  const bound = Math.max(26, 31 * u);
  const shoulder = 42 * u * Math.sin(bend);
  const reach = 44 * u + Math.max(28, u * 25);
  // Keep the entire sequence of boss seals in reach during a sidestep.
  const aim = clamp(baseX + swing, bound, W - bound) - swing;
  const anchor = boss
    ? clamp(aim + shoulder, reach, W - reach) - shoulder
    : aim;
  const cx = anchor + swing;
  const by = cy + u * 85,
    bx = anchor + u * 42 * Math.sin(bend);
  groundShadow(anchor, foot.y, (95 * u) / (1 + 0.38 * a.lift));
  ctx.save();
  ctx.translate(anchor, cy - 38 * u + fade * fade * 160 * u);
  ctx.scale(u, u);
  ctx.globalAlpha = (1 - fade) * clamp(a.time * 6 + 0.28);
  ctx.rotate(fade * (a.lane >= 0 ? 1 : -1) * 0.84);
  drawActor(
    ctx,
    boss && stage === 2 ? "dredger" : boss && stage === 4 ? "relay" : a.kind,
    t,
    {
      crouch: a.crouch,
      bank: a.bank,
      air: clamp(a.lift * 1.9),
      run: speed,
      lunge,
      hurt,
      dead: fade,
      armor: a.armor,
    },
  );
  ctx.restore();
  const spot = boss ? [0, -1, 1, 0, 1, -1][a.cycle % 6] : 0;
  const weakX = spot ? bx + spot * u * 44 : cx,
    weakY = spot ? by - 30 * u : cy;
  a.pose = { cx, cy, u, bx, by, weakX, weakY };
  if (a.dead) return;
  if (boss && !a.warning) {
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.strokeStyle = "#79edf1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bx, by, 84 * u, 128 * u, 0, 0, tau);
    ctx.stroke();
    ctx.restore();
  }
  if (a.warning) {
    if (boss)
      ring(weakX, weakY, Math.max(23, u * 24), a.warning / a.warnLength, false);
    else
      ring(
        cx,
        Math.max(wide ? 48 : 95, cy - u * 70),
        17,
        a.warning / a.warnLength,
        true,
      );
  }
}
function item(obj) {
  const kit = obj.kind === "kit";
  const f = station.project(
    obj.lane * Math.min(1.05, (0.302 * obj.d * W) / station.focal),
    s + obj.d,
  );
  const u = Math.max(0.48, f.unit * (kit ? 0.0051 : 0.0067));
  const x = clamp(f.x, 48 * u + 6, W - 48 * u - 6),
    y = f.y - u * (kit ? 42 : 60) - (kit ? Math.sin(clock * 4) * 3 : 0);
  groundShadow(f.x, f.y, 68 * u);
  glow2(ctx, x, y, 88 * u, kit ? "#2dd596" : "#ee490d");
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  supply(ctx, obj.kind);
  ctx.restore();
  obj.pose = { cx: x, cy: y, u };
}
function projectile(orb) {
  const f = clamp(orb.age / orb.duration),
    start = station.project(laneX(orb.lane, orb.d), s + orb.d, 1.66);
  const x = clamp(mix(start.x, W * 0.5, f) - offset * f * W * 0.15, 28, W - 28);
  const y = mix(start.y, H * 0.58, f) - Math.sin(Math.PI * f) * 0.14 * H;
  const radius = 18 + f * f * 23;
  orb.pose = { x, y, radius };
  ctx.save();
  ctx.translate(x, y);
  glow2(ctx, 0, 0, radius * 2.35, "#6cff37");
  ctx.rotate(clock * 4);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#caff66";
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, tau);
  ctx.stroke();
  ctx.fillStyle = "#aaff35";
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const r = radius * (i % 2 ? 0.54 : 0.9);
    ctx.lineTo(r * Math.cos((i * tau) / 24), r * Math.sin((i * tau) / 24));
  }
  ctx.fill();
  ctx.fillStyle = "#f6ffba";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.37, 0, tau);
  ctx.fill();
  ctx.restore();
}
function weapon() {
  const size = Math.min(H / 420, W / 240);
  const slide = Math.sin((Math.PI * reload) / reloadTime);
  const recoil = reduced ? 0 : kick;
  const x = gunX,
    y = gunY + slide * size * 63;
  const ang = ((gunX - W * 0.76) / W) * 0.47;
  const muzzleX = x + size * (-38 * Math.cos(ang) + 88 * Math.sin(ang)),
    muzzleY = y - 88 * size;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(size, size);
  gun(ctx, recoil, slide, run.power);
  ctx.restore();
  if (!kick || !pending) return;
  const { x: tx, y: ty, hit, power } = pending;
  ctx.save();
  if (kick > 0.52 && !reduced) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = (kick - 0.52) * 1.7;
    const r = (power ? 60 : 43) * size;
    glow2(ctx, muzzleX, muzzleY, r * 1.7, power ? "#ff3e10" : "#ffb74a");
    ctx.strokeStyle = "#ffeb99";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(muzzleX, muzzleY);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = "#fffade";
    ctx.translate(muzzleX, muzzleY);
    ctx.beginPath();
    for (let j = 0; j < 20; j++) {
      const h = j % 2 ? r * (0.47 + 0.5 * Math.random()) : 0.21 * r;
      ctx.lineTo(Math.cos((j * tau) / 20) * h, Math.sin((j * tau) / 20) * h);
    }
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(tx, ty);
  ctx.strokeStyle = hit ? "#fff5b4" : "#fff";
  ctx.lineWidth = 3;
  ctx.globalAlpha = clamp(kick * 2);
  ctx.beginPath();
  ctx.arc(0, 0, 21 - kick * 6, 0, tau);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.rotate(0.25 * tau);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillRect(-1, 9, 2, 15);
  }
  ctx.restore();
}
function paint(dt) {
  const moving = phase === "enter" || phase === "walk" || phase === "sprint";
  const pace = moving && !reduced ? Math.sin(travel * Math.PI) : 0;
  const bob = pace * Math.sin(clock * 14),
    sway = pace * 0.06 * Math.sin(clock * 7);
  const jolt = reduced ? 0 : shake;
  station.render(
    s,
    clock,
    offset + sway + 0.026 * Math.sin(clock) * !reduced,
    0.042 * bob - 0.17 * Math.abs(offset) + jolt * 0.15 * Math.sin(clock * 111),
    -0.087 * offset + sway * 0.46 + jolt * 0.14 * Math.sin(clock * 62),
  );
  ctx.clearRect(0, 0, W, H);
  motes(clock, 31);
  const order = actors.concat(items).sort((a, b) => b.d - a.d);
  for (const a of order)
    if (a.kind === "drum" || a.kind === "kit") item(a);
    else actor(a);
  for (const orb of orbs) projectile(orb);
  const response = 1 - Math.exp(-dt * 13);
  gunX = mix(gunX, W * (0.745 + (aimX / W - 0.5) * 0.24), response);
  gunY = mix(gunY, H * (1 + (aimY / H - 0.5) * 0.06) + bob * 6, response);
  if (phase === "sprint") barrier();
  else weapon();
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = clamp(p.life * 6);
    ctx.fillRect(p.x, p.y, p.r, p.r * 1.7);
  }
  for (const p of popups) {
    ctx.globalAlpha = clamp(p.life * 4);
    text(p.text, p.x, p.y, 19, p.color);
  }
  ctx.globalAlpha = 1;
  if (damage) {
    const g = ctx.createRadialGradient(
      W / 2,
      H / 2,
      0,
      W / 2,
      H / 2,
      Math.hypot(W, H) * 0.52,
    );
    g.addColorStop(0, "#ff111100");
    g.addColorStop(1, "#ff2019");
    ctx.globalAlpha = damage * 1.45;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  if (phase === "enter") {
    ctx.globalAlpha = clamp(Math.sin(travel * Math.PI) * 2);
    text("S T O P   0" + (stage + 1), W / 2, H * 0.39, 17, colors.gold);
    text(
      stops[stage].toUpperCase(),
      W / 2,
      H * 0.39 + 39,
      Math.min(W / 13, 41),
      colors.cream,
      "Rail",
    );
    ctx.globalAlpha = 1;
  }
  if (phase === "clear")
    text("CLEAR", W / 2, H * 0.38, 32, colors.mint, "Rail");
}
let last = 0;
function frame(now) {
  const dt = clamp((now - last) * 0.001, 0, 0.07);
  if (mode === "menu") {
    if (now - last > 32) {
      last = now;
      clock += dt;
      menuFrame();
    }
  } else if (mode === "run") {
    last = now;
    step(dt);
    if (mode === "run") paint(dt);
  } else last = now;
  requestAnimationFrame(frame);
}
async function boot() {
  await art();
  station = createStation($("world"));
  resize();
  title();
  menuFrame();
  window.addEventListener("resize", () => {
    resize();
    if (mode === "menu" || mode === "help") menuFrame();
    else paint(0);
  });
  $("play").disabled = false;

  frame(performance.now());
}
boot().catch(fallback);
