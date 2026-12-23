// Says where a German number plate comes from while you type.
(() => {
  const form = document.getElementById('plate'), box = form.elements.code, out = form.querySelector('output'); let list = null;
  const link = (code, text) => { const a = document.createElement('a'); a.href = '/tools/Kennzeichen-Finder/' + (code ? '?code=' + encodeURIComponent(code) : ''); a.textContent = text; return a; };
  const load = () => list ??= fetch('/tools/Kennzeichen-Finder/data/plates.de.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { list = null; throw e; });
  async function answer() {
    const q = box.value.trim().toUpperCase(); if (!q) return out.replaceChildren(link('', 'Open the Kennzeichen-Finder'));
    let L; try { L = await load(); } catch { return out.replaceChildren('The list could not be loaded. ', link(q, 'Look it up in the Kennzeichen-Finder')); }
    if (q != box.value.trim().toUpperCase()) return; const hit = L.filter(p => p.code == q);
    if (hit.length) return out.replaceChildren(hit.map(p => p.name == p.state ? p.name : p.name + ', ' + p.state).join(' or ') + '. ', link(q, 'Show it on the map'));
    const more = L.filter(p => p.code.startsWith(q)).slice(0, 5).map(p => p.code);
    out.replaceChildren(more.length ? 'Keep typing: ' + more.join(', ') : 'No German number plate starts with ' + q + '.');
  }
  box.addEventListener('input', answer); box.addEventListener('focus', () => load().catch(() => {}), { once: true });
  form.addEventListener('submit', () => { box.value = box.value.trim().toUpperCase(); }); if (box.value) answer();
})();
