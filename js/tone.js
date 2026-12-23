// A tone in noise and its spectrum, one frame at a time.
(() => {
  const el = document.getElementById('sim'), cv = el.querySelector('canvas'), g = cv.getContext('2d'), [F, Q] = el.querySelectorAll('input'), N = 256, B = 70, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = [...Array(B)].map((_, k) => Float32Array.from({ length: N }, (_, i) => Math.cos(2 * Math.PI * k * i / N))), D = [...Array(B)].map((_, k) => Float32Array.from({ length: N }, (_, i) => Math.sin(2 * Math.PI * k * i / N)));
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()), s = new Float32Array(N), m = new Float32Array(B); let ph = 0, W, H, last = 0, seen = true;
  function size() { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
  function step(first) {
    const f = +F.value, n = Q.value / 100 * 2.6; ph += .5; for (let i = 0; i < N; i++) s[i] = Math.sin(2 * Math.PI * f * i / N + ph) + n * gauss();
    for (let k = 0; k < B; k++) { let a = 0, b = 0; for (let i = 0; i < N; i++) { a += s[i] * C[k][i]; b += s[i] * D[k][i]; } const v = Math.hypot(a, b) / (N / 2); m[k] = first ? v : m[k] + (v - m[k]) * .35; }
    g.clearRect(0, 0, W, H); const h = H * .38, a = h / 2 / Math.max(1.3, 1 + n * 1.9); g.strokeStyle = '#8ff0ff'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < N; i++) { const x = i / (N - 1) * W, y = h / 2 + 4 - s[i] * a; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    const w = W / (B - 1), b = H - 6, t = H * .5; for (let k = 1; k < B; k++) { const y = Math.min(1, m[k] / 1.15) * t; g.fillStyle = k == f ? '#ffcf33' : '#7f76ee'; g.fillRect((k - 1) * w + 1, b - y - 2, Math.max(1.5, w - 2.5), y + 2); }
  }
  size(); step(true); addEventListener('resize', () => { size(); step(true); }); new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(cv);
  if (still) for (const i of [F, Q]) i.addEventListener('input', () => step(true)); else { const loop = t => { requestAnimationFrame(loop); if (seen && t - last > 70) { last = t; step(); } }; requestAnimationFrame(loop); }
})();
