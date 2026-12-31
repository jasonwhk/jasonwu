// Short synthesized effects. No external audio or media permissions.
let audio, noise;
export function enable() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const channel = noise.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = 2 * Math.random() - 1;
  }
  if (audio.state === "suspended") audio.resume().catch(() => {});
}
function burst(freq, end, duration, amp, wave = "noise", delay = 0) {
  const t = audio.currentTime + delay;
  const env = audio.createGain();
  env.connect(audio.destination);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(amp, t + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  let src, control;
  if (wave === "noise") {
    src = audio.createBufferSource();
    src.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    src.connect(filter).connect(env);
    control = filter.frequency;
  } else {
    src = audio.createOscillator();
    src.type = wave;
    src.connect(env);
    control = src.frequency;
  }
  control.setValueAtTime(freq, t);
  control.exponentialRampToValueAtTime(end, t + duration);
  src.start(t);
  src.stop(t + duration);
}
export function fx(type) {
  if (!audio) return;
  switch (type) {
    case "slide":
      burst(480, 2600, 0.17, 0.24);
      burst(880, 120, 0.31, 0.16, "noise", 0.12);
      break;
    case "spit":
      burst(1300, 85, 0.44, 0.17, "triangle");
      burst(780, 120, 0.33, 0.2);
      break;
    case "bang":
      burst(4900, 90, 0.32, 0.55);
      burst(165, 36, 0.22, 0.52, "sine");
      burst(1540, 400, 0.32, 0.15, "noise", 0.075);
      break;
    case "crit":
      burst(1420, 620, 0.13, 0.09, "triangle");
      burst(4200, 1600, 0.08, 0.19);
      break;
    case "hit":
      burst(340, 76, 0.14, 0.21, "triangle");
      break;
    case "reload":
      burst(2200, 400, 0.13, 0.29);
      burst(3300, 280, 0.19, 0.3, "noise", 0.32);
      burst(860, 140, 0.1, 0.12, "square", 0.43);
      break;
    case "alert":
      burst(910, 170, 0.62, 0.33);
      burst(118, 54, 0.54, 0.11, "sawtooth");
      break;
    case "hurt":
      burst(120, 25, 0.58, 0.35, "triangle");
      burst(1200, 170, 0.38, 0.45);
      break;
    case "boom":
      burst(820, 120, 0.95, 0.75);
      burst(126, 21, 0.85, 0.66, "sine");
      burst(1560, 90, 0.53, 0.42, "noise", 0.11);
      break;
    case "kit":
      burst(410, 1360, 0.28, 0.16, "sine");
      break;
    case "go":
      burst(520, 151, 0.9, 0.31);
      burst(606, 603, 0.69, 0.08, "sine");
      break;
  }
}
