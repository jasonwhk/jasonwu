import { createStation, stops } from "./station.js";
import { drawActor, gun, supply, glow2 } from "./art.js";
import { enable, fx } from "./fx.js";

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
// Entries are spawn time, lane and character. A stop completes only once
// the last scheduled actor is gone, including delayed flankers.
const routes = [
  [
    [[0, 0, "porter"]],
    [
      [0, -1, "porter"],
      [0.76, 1, "porter"],
    ],
    [
      [0, 0.85, "rush"],
      [0.6, -0.85, "porter"],
      [1.9, 0, "porter"],
    ],
    [
      [0, -1, "porter"],
      [0.22, 1, "porter"],
      [1.4, 0, "rush"],
      [2.65, -1, "porter"],
    ],
    [
      [0, 0, "guard"],
      [0.7, -1, "porter"],
      [1.55, 1, "rush"],
      [2.7, 0.45, "porter"],
    ],
  ],
  [
    [
      [0, 0.8, "rush"],
      [0.8, -1, "rush"],
      [1.9, 0.35, "porter"],
    ],
    [
      [0, -1, "guard"],
      [0.45, 1, "porter"],
      [1.5, 0, "rush"],
      [2.7, 1, "guard"],
    ],
    [
      [0, 0.8, "porter"],
      [0.25, -1, "porter"],
      [1, 0, "guard"],
      [2.1, 1, "rush"],
      [3.2, -1, "rush"],
    ],
    [
      [0, -0.8, "rush"],
      [0.31, 0.8, "rush"],
      [1.8, 0, "guard"],
      [2.56, -1, "porter"],
    ],
    [
      [0, -1, "guard"],
      [0.4, 1, "guard"],
      [1.45, 0, "rush"],
      [2.65, 1, "rush"],
      [3.55, -1, "porter"],
    ],
  ],
  [
    [
      [0, 0, "rush"],
      [0.45, -1, "guard"],
      [0.95, 1, "porter"],
      [2.35, 0.2, "rush"],
    ],
    [
      [0, 1, "guard"],
      [0.5, -1, "rush"],
      [1.4, 0.1, "porter"],
      [2.1, -0.8, "guard"],
      [3, 1, "rush"],
    ],
    [
      [0, -1, "guard"],
      [0, 1, "guard"],
      [1.25, 0, "rush"],
      [2.3, -1, "rush"],
      [3.1, 1, "porter"],
    ],
    [[0, 0, "chief"]],
  ],
];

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
  stage = 0;
  station.build(stage);
  clock = 0;
  $("record").textContent = best
    ? "BEST   " + String(best).padStart(6, "0")
    : "";
}
$("help").onclick = () =>
  panel(
    "help",
    "Field manual",
    "How to play",
    "<p><b>Tap an enemy to fire.</b> You move automatically. Aim for the head. Shoot twice to get through a visor.</p><p><b>Tap the ammo to reload early.</b> An empty magazine reloads automatically. A red ring means an attack is coming.</p><p>Shoot red barrels to blast nearby enemies and green kits to heal. Chain five kills without missing or taking damage for three gold rounds.</p>",
    title,
    "Got it",
  );
function start() {
  if (sound) enable();
  run = {
    score: 0,
    kills: 0,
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
$("play").onclick = start;
function pause() {
  if (mode !== "run") return;
  panel(
    "pause",
    stops[stage],
    "Paused",
    "Tap the undead to shoot. Aim for glowing eyes.<br>Tap your ammo to reload.",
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
      " best chain</p>" +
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
      "scaleX(" + clamp(boss.hp / 24) + ")";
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
  events = routes[stage][beat].map(([time, lane, kind]) => ({
    time,
    lane,
    kind,
  }));
  if (stage === 0 && beat === 0) tip("Tap the undead • Aim for the head", 3.3);
  if (stage === 0 && beat === 1) tip("Tap your ammo to reload early");
  if (stage === 0 && beat === 2) tip("Shoot the green kit to heal");
  if (beat === 3 && stage === 0) tip("Shoot the red barrel");
  if (stage === 0 && beat === 4)
    tip("Break the visor • Then hit the head", 2.4);
  if (stage === 2 && beat === 3)
    tip("Break the gold seals • Stop his attack", 3.6);
  if (
    (stage === 0 && beat === 3) ||
    (stage === 1 && beat === 2) ||
    (stage === 2 && beat === 1)
  )
    items.push({ kind: "drum", d: 4.7, lane: 0 });
  if (
    (stage === 0 && beat === 2) ||
    (stage === 1 && beat === 3) ||
    (stage === 2 && beat === 2)
  )
    items.push({ kind: "kit", d: 4.15, lane: stage === 1 ? -0.93 : 0.92 });
}
function spawn({ kind, lane }) {
  const boss = kind === "chief";
  const a = {
    kind,
    lane,
    d: boss ? 8.5 : 7.7 + Math.random() * 0.9,
    time: 0,
    seed: Math.random() * 5,
    hp: boss ? 24 : kind === "guard" ? 4 : kind === "rush" ? 2 : 3,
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
    sfx("boom");
    updateUI();
  }
}
function changeBeat() {
  if (++beat === routes[stage].length) {
    if (stage === 2) {
      run.score += run.health * 500;
      results(true);
      return;
    }
    run.score += 1000;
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
  phase = "walk";
}
function hurt(a) {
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
  if (a.kind !== "chief") {
    a.d = 4.75;
    a.cool = 0.47;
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
  const boss = a.kind === "chief";
  if (a.warning > 0) {
    a.warning = Math.max(0, a.warning - dt);
    if (!a.warning) {
      hurt(a);
      a.cycle++;
      a.cool = boss ? 0.6 : 0.18;
    }
  } else if (!a.cool) {
    const limit = boss ? 5.4 : 2.55;
    a.d = Math.max(limit, a.d - dt * a.speed * (a.hurt && !boss ? 0.34 : 1));
    if (a.d <= limit) {
      a.warnLength = boss
        ? a.hp <= 8
          ? 1.18
          : 1.68
        : a.kind === "rush"
          ? 0.79
          : 0.96;
      a.warning = a.warnLength;
      sfx("alert");
    }
  }
  if (boss) a.lane = 0.36 * Math.sin(a.time * 1.72);
}
function step(dt) {
  clock += dt;
  elapsed += dt;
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
  if (phase === "wave") {
    while (events.length && events[0].time <= elapsed) spawn(events.shift());
    for (const a of actors) {
      enemyStep(a, dt);
      if (mode !== "run") return;
    }
    actors = actors.filter((a) => a.dead < 0.46);
    if (!events.length && !actors.length) {
      phase = "clear";
      elapsed = 0;
    }
  } else if (phase === "clear") {
    if (elapsed > 1) changeBeat();
  } else {
    travel = clamp(elapsed / (phase === "enter" ? 1.8 : 1.72));
    s =
      phase === "enter"
        ? mix(-3, 0, ease(travel))
        : 7 * (beat - 1 + ease(travel));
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
    if (a.hp === 16 || a.hp === 8) {
      a.d = 7.15;
      events.push({
        time: elapsed + 0.18,
        lane: a.hp === 16 ? -1 : 1,
        kind: "rush",
      });
      if (a.hp === 8)
        events.push({ time: elapsed + 0.8, lane: -1, kind: "porter" });
    }
    label(q.weakX, q.weakY - 24, "BREAK!", colors.mint);
    shake = 0.13;
  }
  updateUI();
}
function shoot(x, y) {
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
  const picks = [];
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
        priority: weak ? -10 : head ? a.d - 1 : a.d,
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
  const pick = picks.sort((a, b) => a.priority - b.priority)[0];
  pending = { x, y, hit: !!pick, power };
  if (pick) {
    run.hits++;
    if (pick.item) {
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
canvas.addEventListener("pointerdown", (e) => {
  if (e.button === 0) {
    e.preventDefault();
    shoot(e.clientX, e.clientY);
  }
});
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
  const drift =
    (a.kind === "rush" ? 0.18 : 0.064) * Math.sin(t * 3.4) * clamp(a.d - 2.8);
  const lane = clamp(a.lane + drift, -1, 1);
  const x =
    lane *
    Math.min(
      stage === 1 ? 1.08 : 1.55,
      ((0.264 + 0.053 * clamp(a.d - 3)) * a.d * W) / station.focal,
    );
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
  const cy =
    foot.y -
    u * (233 - lunge * 23 + hurt * 8) -
    Math.max(0, 1 - a.time / 0.32) * u * -40;
  const baseX = foot.x + (a.kind === "rush" ? 9 : 4) * u * Math.sin(t * 4);
  const speed = a.warning ? 0.25 : 0.92;
  const bend =
    -0.1 +
    0.125 * Math.sin(t * (a.kind === "rush" ? 9 : 5.7)) * speed +
    0.29 * lunge -
    0.44 * hurt;
  const cx = baseX + u * (127 * Math.sin(bend) - 5);
  const by = cy + u * 85,
    bx = baseX + u * 42 * Math.sin(bend);
  groundShadow(foot.x, foot.y, 95 * u);
  ctx.save();
  ctx.translate(baseX, cy - 38 * u + fade * fade * 160 * u);
  ctx.scale(u, u);
  ctx.globalAlpha = (1 - fade) * clamp(a.time * 6 + 0.28);
  ctx.rotate(fade * (a.lane >= 0 ? 1 : -1) * 0.84);
  drawActor(ctx, a.kind, t, {
    run: speed,
    lunge,
    hurt,
    dead: fade,
    armor: a.armor,
  });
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
  const x = f.x,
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
  const moving = phase === "enter" || phase === "walk";
  const pace = moving && !reduced ? Math.sin(travel * Math.PI) : 0;
  const bob = pace * Math.sin(clock * 14),
    sway = pace * 0.06 * Math.sin(clock * 7);
  const jolt = reduced ? 0 : shake;
  station.render(
    s,
    clock,
    sway + 0.026 * Math.sin(clock) * !reduced,
    0.042 * bob + jolt * 0.15 * Math.sin(clock * 111),
    sway * 0.46 + jolt * 0.14 * Math.sin(clock * 62),
  );
  ctx.clearRect(0, 0, W, H);
  motes(clock, 31);
  const order = actors.concat(items).sort((a, b) => b.d - a.d);
  for (const a of order)
    if (a.kind === "drum" || a.kind === "kit") item(a);
    else actor(a);
  const response = 1 - Math.exp(-dt * 13);
  gunX = mix(gunX, W * (0.745 + (aimX / W - 0.5) * 0.24), response);
  gunY = mix(gunY, H * (1 + (aimY / H - 0.5) * 0.06) + bob * 6, response);
  weapon();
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
  $("play").querySelector("span").textContent = "Start run";
  frame(performance.now());
}
boot().catch(fallback);
