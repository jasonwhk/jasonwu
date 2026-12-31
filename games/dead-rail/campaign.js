// Each cue gives the actor, its entry side (-, + or 0) and the movement.
// An ampersand pairs two arrivals. A dash by itself gives the player a beat.
const cast = { p: "porter", r: "rush", g: "guard", s: "spitter", b: "chief" };
const moves = {
  x: "cross",
  z: "weave",
  j: "jump",
  d: "drop",
  f: "flank",
  c: "charge",
  h: "hide",
};
function scene(path, interval, script, prop = "", hint = "") {
  const entries = [];
  for (const [i, group] of script.split(" ").entries()) {
    if (group === "–") continue;
    for (const cue of group.split("&")) {
      const [role, side, move] = cue;
      const lane = { "-": -1, "+": 1, 0: 0 }[side];
      const kind = cast[role];
      if (!kind || lane == null || (move && !moves[move]))
        throw Error("Invalid encounter " + cue);
      entries.push({
        time: i * interval,
        lane,
        kind,
        move: moves[move] || "walk",
      });
    }
  }
  return {
    path,
    entries,
    prop,
    hint,
    duration: Math.max(3, entries.at(-1).time + 2),
  };
}
export const campaign = [
  {
    name: "Platform 13",
    waves: [
      scene(
        "creep",
        1.65,
        "p0 p-x p+",
        "",
        "Tap the undead • Aim for the head",
      ),
      scene(
        "bend",
        1.3,
        "p-f p+x r-z p+",
        "",
        "Swipe left or right to dodge attacks",
      ),
      scene("push", 1.15, "r+ p-x p+f r0", "kit", "Shoot green kits to heal"),
      scene(
        "retreat",
        1.22,
        "p-&p+ r0j p+x r-f p0",
        "drum",
        "Shoot a barrel to blast a crowd",
      ),
      scene(
        "bend",
        1.15,
        "g0 p+x r-z p+f g-",
        "",
        "Break the visor • Then hit the head",
      ),
      scene(
        "rush",
        1.03,
        "r-z p+f p0 g-x r+j p-d",
        "kit",
        "Tap your ammo to reload early",
      ),
    ],
  },
  {
    name: "Night Express",
    waves: [
      scene("rush", 1.06, "r-x r+f p0 r-j p+z"),
      scene("bend", 1.12, "g+ p-h r+x p-d g0c", "drum"),
      scene("retreat", 1.1, "p-d p+x g0 r-j r+z p-h", "kit"),
      scene("push", 1.03, "r-f&r+f – g0c p+x p-j r+z", "drum"),
      scene("rush", 0.98, "p0d r+z g-x r0j p+f g-c", "kit"),
      scene("retreat", 1.08, "g-&g+ – r0j p-x p+d r-z p0h"),
    ],
  },
  {
    name: "Floodworks",
    boss: "The Dredger",
    seals: 4,
    waves: [
      scene(
        "creep",
        1.48,
        "s- p+x s+ r-z",
        "",
        "Shoot green orbs or dodge them",
      ),
      scene("bend", 1.12, "p+d s-z g+ r0j p-f s+", "drum"),
      scene("retreat", 1.1, "g0c s+ r-f p+x r0d s-z", "kit"),
      scene("rush", 1, "r+j r-x s0 g+c p-d s+z"),
      scene("bend", 1.07, "s-&p+ g0h r+x p-f s0 r-j", "kit"),
      scene("duel", 1, "b0", "", "Break the gold seals • Dodge the slam"),
    ],
  },
  {
    name: "Skybridge",
    waves: [
      scene("rush", 0.98, "r-j p+d r0z s-x p+f g0c"),
      scene("bend", 1.08, "p-x s+ g0c p-d r+z r-x", "drum"),
      scene("retreat", 0.99, "r+f&r-f – s0z g+x p-d r0j s+", "kit"),
      scene("rush", 1, "g-h r+j p-x s0 r+d g-c p+"),
      scene("push", 1.02, "s+z p0h r-x g+d p-f s0 r+j", "drum"),
      scene("bend", 1.08, "r-x g+ s0z p+d r-j g+c s-", "kit"),
    ],
  },
  {
    name: "Signal Vault",
    boss: "The Relay",
    seals: 5,
    waves: [
      scene("bend", 1.04, "g-c s+x r0d p+f r-j s0z"),
      scene("retreat", 1.06, "s-&s+ – r0j g-h r+z p0d r-x", "kit"),
      scene("rush", 1.04, "p-x p+d g0c s- g+f r0z p-h", "drum"),
      scene("push", 0.98, "r+j p-f s0x r+d g-c s+z p0h"),
      scene("bend", 1.05, "g0c s-x r+j p0d s+ r-z g+x", "kit"),
      scene("duel", 1, "b0", "", "Break the seals • Shoot incoming orbs"),
    ],
  },
  {
    name: "The Foundry",
    waves: [
      scene("retreat", 0.99, "g-x p+f r0j s-z p+d g0c r-x"),
      scene("rush", 1.03, "r-z&r+x – p0d s+ g-c r0j p+f", "drum"),
      scene("bend", 1, "s+f g-h r0j s-x g+c r0z p-d", "kit"),
      scene("push", 1.02, "p+f&p-f g0c r+x s-d p0h r+z s-", "drum"),
      scene("rush", 0.98, "g0d s+x p-z r+j g-h s0 r-f"),
      scene("retreat", 1, "s0z r-j g+x p-f s+ r0d g-c p+h", "kit"),
    ],
  },
  {
    name: "End of the Line",
    boss: "The Conductor",
    seals: 7,
    waves: [
      scene("push", 1, "p-d r+z s-x g0c r+j p-f s+"),
      scene("bend", 0.98, "r0j g-x p+d s0 r-z g+f s-c", "kit"),
      scene("retreat", 1.04, "g+&s- r0j p-x g+c s0z r-d r+f", "drum"),
      scene("rush", 0.98, "s+x p-d r0z g+c s-h r+j p0f g-x"),
      scene("bend", 1.02, "r-j&r+j – g0c s+x p-d r+f s0z g-h", "kit"),
      scene("duel", 1, "b0", "", "Break all seven seals"),
    ],
  },
];
