// Two bands of filtered noise follow the air speed and edge pressure.
// A landing excites the snow band, which falls silent during a jump.
export function raceSound(context) {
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
    source.connect(filter).connect(level).connect(context.destination);
    source.start(0, Math.random() * 2);
    return (freq, volume) => {
      const t = context.currentTime;
      filter.frequency.setTargetAtTime(freq, t, 0.08);
      level.gain.setTargetAtTime(volume, t, 0.033);
    };
  }
  const wind = layer("lowpass", 0.55),
    cut = layer("bandpass", 0.75);
  return (p) => {
    if (!p) {
      wind(200, 0);
      cut(600, 0);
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
      p.y > 0.03 ? 0 : 0.026 * speed + 0.045 * pressure + 0.14 * p.impact,
    );
  };
}
