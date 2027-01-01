import { bigJump, clamp, finish } from "./piste.js?v=5";
// Two bands of filtered noise follow the air speed and edge pressure. A third
// is the avalanche. Heartbeat, landings and the finish crowd join on cue.
export function raceSound(context) {
  const out = context.createDynamicsCompressor();
  out.connect(context.destination);
  const buffer = context.createBuffer(
    1,
    context.sampleRate * 3,
    context.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function layer(type, q) {
    const source = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      level = context.createGain();
    filter.type = type;
    filter.Q.value = q;
    level.gain.value = 0;
    source.buffer = buffer;
    source.loop = true;
    source.connect(filter).connect(level).connect(out);
    source.start(0, Math.random() * 2);
    return (freq, volume, glide = 0.033) => {
      const t = context.currentTime;
      filter.frequency.setTargetAtTime(freq, t, 0.08);
      level.gain.setTargetAtTime(volume, t, glide);
    };
  }
  const wind = layer("lowpass", 0.55),
    cut = layer("bandpass", 0.75),
    roar = layer("lowpass", 1.1),
    cheer = layer("bandpass", 0.9);
  // A falling tone with a few overtones, so that small speakers carry it too.
  function thump(from, to, length, volume, delay = 0) {
    const t = context.currentTime + delay;
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, t);
    level.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    level.gain.exponentialRampToValueAtTime(0.0001, t + length);
    level.connect(out);
    for (const [type, part] of [
      ["sine", 1],
      ["triangle", 2],
    ]) {
      const tone = context.createOscillator();
      tone.type = type;
      tone.frequency.setValueAtTime(from * part, t);
      tone.frequency.exponentialRampToValueAtTime(to * part, t + length);
      tone.connect(level);
      tone.start(t);
      tone.stop(t + length + 0.02);
    }
  }
  function burst(freq, length, volume) {
    const t = context.currentTime;
    const source = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      level = context.createGain();
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(freq / 6, t + length);
    level.gain.setValueAtTime(volume, t);
    level.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter).connect(level).connect(out);
    source.start(t, Math.random() * 2);
    source.stop(t + length);
  }
  function cowbell(volume) {
    const t = context.currentTime + Math.random() * 0.05;
    const level = context.createGain();
    const pitch = 0.9 + Math.random() * 0.35;
    level.gain.setValueAtTime(volume, t);
    level.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    level.connect(out);
    for (const f of [562, 845]) {
      const tone = context.createOscillator();
      tone.type = "triangle";
      tone.frequency.value = f * pitch;
      tone.connect(level);
      tone.start(t);
      tone.stop(t + 0.3);
    }
  }
  // A recorded crowd (folla_fiera by Flylab, Freesound 121877, CC0), shared
  // with Any City Madness. Without it the bells and the cheering still play.
  const voices = context.createGain();
  voices.gain.value = 0;
  voices.connect(out);
  fetch("../any-city/audio/crowd.mp3")
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then((data) => context.decodeAudioData(data))
    .then((crowd) => {
      const source = context.createBufferSource();
      source.buffer = crowd;
      source.loop = true;
      source.loopStart = 0.2;
      source.loopEnd = 9.7;
      source.playbackRate.value = 1.12;
      source.connect(voices);
      source.start(0, 0.2);
    })
    .catch(() => {});
  function people(amount, glide = 0.2) {
    const t = context.currentTime;
    voices.gain.setTargetAtTime(1.5 * amount, t, glide);
    cheer(950 + 350 * Math.sin(t * 2.3), 0.13 * amount, glide);
  }
  let beat = 0,
    bell = 0,
    closing = 0;
  function play(p) {
    const t = context.currentTime;
    if (!p) {
      wind(200, 0);
      cut(600, 0);
      roar(90, 0);
      if (t > closing) people(0);
      return;
    }
    const speed = p.speed / 38,
      pressure = Math.abs(p.lean) + Math.abs(p.slip) + p.brake;
    wind(
      120 + 660 * speed * speed + 175 * p.tuck,
      0.25 * speed * speed + 0.038 * p.tuck,
    );
    cut(
      670 + 660 * pressure + 390 * Math.sin(p.s * 0.85),
      Math.abs(p.y) > 0.03
        ? 0
        : 0.026 * speed + 0.045 * pressure + 0.14 * p.impact,
    );
    const gap = p.slide == null ? 999 : p.s - p.slide;
    const near = clamp((95 - gap) / 80, 0, 1);
    roar(70 + 210 * near, 0.62 * near * near);
    // The heart beats faster towards the ravine, or with the snow at your back.
    const ravine = bigJump - p.s;
    const fear = Math.max(
      ravine > 0 && ravine < 120 ? 1 - ravine / 150 : 0,
      gap < 38 ? 1 - gap / 60 : 0,
    );
    if (fear && !p.fall && t >= beat) {
      beat = t + 0.62 - 0.27 * fear;
      thump(92, 48, 0.13, 0.34 + 0.3 * fear);
      thump(78, 42, 0.12, 0.22 + 0.2 * fear, 0.13);
    }
    const crowd = p.fall ? 0 : clamp(1 - (finish - p.s) / 150, 0, 1);
    people(crowd * 0.8);
    if (crowd && t >= bell) {
      bell = t + 0.09 + Math.random() * 0.16;
      cowbell(0.03 + 0.05 * crowd);
    }
  }
  play.land = (power) => {
    thump(125, 38, 0.3, 0.3 + 0.45 * power);
    burst(900 + 1900 * power, 0.32, 0.18 + 0.3 * power);
  };
  play.crash = () => {
    thump(150, 30, 0.5, 0.85);
    burst(3400, 0.75, 0.6);
  };
  play.finish = () => {
    const t = context.currentTime;
    closing = t + 3.2;
    people(1.15, 0.05);
    for (let i = 0; i < 16; i++)
      setTimeout(() => context.currentTime < closing && cowbell(0.07), i * 170);
    setTimeout(
      () => context.currentTime >= closing - 0.1 && people(0, 0.7),
      3200,
    );
  };
  play.quiet = () => {
    closing = 0;
    people(0, 0.1);
  };
  return play;
}
