'use strict';
{
const $ = id => document.getElementById(id);
const LANGS = { en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese', nl: 'Dutch', pl: 'Polish', ru: 'Russian', ja: 'Japanese', zh: 'Chinese', ko: 'Korean', ar: 'Arabic', hi: 'Hindi' };
const VOICE = { en: 'en-GB', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', pt: 'pt-PT', nl: 'nl-NL', pl: 'pl-PL', ru: 'ru-RU', ja: 'ja-JP', zh: 'zh-CN', ko: 'ko-KR', ar: 'ar-SA', hi: 'hi-IN' };
// a few phrases that need no internet
const PHRASES = {
  en: ['Hello', 'Thank you', 'Yes', 'No', 'Where is the toilet?', 'How much is it?', 'I don’t understand', 'The bill, please', 'Help!'],
  es: ['Hola', 'Gracias', 'Sí', 'No', '¿Dónde está el baño?', '¿Cuánto cuesta?', 'No entiendo', 'La cuenta, por favor', '¡Ayuda!'],
  fr: ['Bonjour', 'Merci', 'Oui', 'Non', 'Où sont les toilettes ?', 'Combien ça coûte ?', 'Je ne comprends pas', 'L’addition, s’il vous plaît', 'Au secours !'],
  de: ['Hallo', 'Danke', 'Ja', 'Nein', 'Wo ist die Toilette?', 'Wie viel kostet das?', 'Ich verstehe nicht', 'Die Rechnung, bitte', 'Hilfe!'],
  it: ['Ciao', 'Grazie', 'Sì', 'No', 'Dov’è il bagno?', 'Quanto costa?', 'Non capisco', 'Il conto, per favore', 'Aiuto!'],
  pt: ['Olá', 'Obrigado', 'Sim', 'Não', 'Onde fica a casa de banho?', 'Quanto custa?', 'Não entendo', 'A conta, por favor', 'Socorro!'],
  nl: ['Hallo', 'Dank je wel', 'Ja', 'Nee', 'Waar is het toilet?', 'Hoeveel kost het?', 'Ik begrijp het niet', 'De rekening, alstublieft', 'Help!'],
  pl: ['Dzień dobry', 'Dziękuję', 'Tak', 'Nie', 'Gdzie jest toaleta?', 'Ile to kosztuje?', 'Nie rozumiem', 'Poproszę rachunek', 'Pomocy!'],
  ru: ['Здравствуйте', 'Спасибо', 'Да', 'Нет', 'Где туалет?', 'Сколько это стоит?', 'Я не понимаю', 'Счёт, пожалуйста', 'Помогите!'],
  ja: ['こんにちは', 'ありがとうございます', 'はい', 'いいえ', 'トイレはどこですか？', 'いくらですか？', 'わかりません', 'お会計をお願いします', '助けて！'],
  zh: ['你好', '谢谢', '是', '不是', '洗手间在哪里？', '多少钱？', '我不明白', '请结账', '救命！'],
  ko: ['안녕하세요', '감사합니다', '네', '아니요', '화장실이 어디예요?', '얼마예요?', '이해하지 못해요', '계산해 주세요', '도와주세요!'],
  ar: ['مرحبا', 'شكرا', 'نعم', 'لا', 'أين الحمام؟', 'كم السعر؟', 'لا أفهم', 'الحساب من فضلك', 'النجدة!'],
  hi: ['नमस्ते', 'धन्यवाद', 'हाँ', 'नहीं', 'शौचालय कहाँ है?', 'यह कितने का है?', 'मुझे समझ नहीं आया', 'बिल दीजिए', 'मदद कीजिए!'],
};
const load = (k, d) => { try { return localStorage.getItem('translator.' + k) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('translator.' + k, v); } catch {} };

/* ---------- which language is this? ---------- */
const WORDS = { en: 'the and is are you to of in that it for with have this not was my where what how hello thank please', es: 'el la los las que de y en un una es por con para no está como pero gracias hola qué dónde muy yo', fr: 'le la les des et est un une que pour dans pas vous je ne avec sur ce qui bonjour merci où très nous', de: 'der die das und ist nicht ich ein eine zu mit auf für von wir sie es den dem wo wie danke hallo bitte auch', it: 'il lo la gli che di è un una per non con sono come ma grazie ciao dove questo della molto io del', pt: 'o a os as que de e em um uma é não com para por mas obrigado olá onde você muito está do da eu', nl: 'de het een en van is dat niet ik je op te zijn met voor maar waar hoe dank hallo wij ook deze', pl: 'i w nie na to jest się z że do jak ale gdzie dziękuję co tak ja jestem czy dla po od' };
const SIGNS = [[/[ñ¿¡]/g, 'es', 3], [/[ãõ]/g, 'pt', 3], [/[ßäöü]/g, 'de', 1.5], [/[ąęłńśźż]/g, 'pl', 3], [/[êèùûœëî]/g, 'fr', 1], [/[àìò]\b/g, 'it', 1.2], [/ij/g, 'nl', .6], [/ç/g, 'fr', .6], [/ç/g, 'pt', .6], [/[áíóú]/g, 'es', .5], [/[áíóú]/g, 'pt', .4], [/sch|ung\b/g, 'de', .6], [/tion\b|ing\b|th/g, 'en', .5], [/\b(l|d|j|qu|c|n)['’]/g, 'fr', 1.2]];
function guess(s) {
  const has = r => (s.match(r) || []).length; if (has(/[\u3040-\u30ff]/g)) return 'ja'; if (has(/[\uac00-\ud7af]/g)) return 'ko'; const n = s.length / 5; if (has(/[\u4e00-\u9fff]/g) > n) return 'zh'; if (has(/[\u0400-\u04ff]/g) > n) return 'ru'; if (has(/[\u0600-\u06ff]/g) > n) return 'ar'; if (has(/[\u0900-\u097f]/g) > n) return 'hi';
  const t = s.toLowerCase(), w = t.match(/[\p{L}]+/gu) || [], sc = {}; for (const l in WORDS) { const d = new Set(WORDS[l].split(' ')); sc[l] = w.reduce((a, x) => a + (d.has(x) ? (x.length > 1 ? 1 + x.length * .12 : .4) : 0), 0); } for (const [r, l, v] of SIGNS) sc[l] += (t.match(r) || []).length * v;
  const best = Object.entries(sc).sort((a, b) => b[1] - a[1]); if (best[0][1] > .3) return best[0][0]; const own = (navigator.language || 'en').slice(0, 2); return LANGS[own] ? own : 'en';
}

/* ---------- asking for the translation ---------- */
const bytes = s => new TextEncoder().encode(s).length, MOST = 480; // the service takes 500 bytes at a time
function cut(s) { // into sentences, then words, and only then anywhere
  const out = []; let now = ''; const push = () => { if (now) out.push(now); now = ''; }; const add = (p, next) => { if (bytes(now + p) <= MOST) now += p; else { push(); if (bytes(p) <= MOST) now = p; else next(p); } };
  for (const line of s.split(/(\n+)/)) { if (/^\n+$/.test(line)) { push(); out.push(line); continue; } for (const q of line.match(/[^.!?。！？]+[.!?。！？]*\s*|[.!?。！？]+\s*/g) || []) add(q, p => { for (const x of p.match(/\S+\s*|\s+/g)) add(x, y => { for (const c of y) add(c, () => {}); }); }); push(); } return out;
}
const tidy = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
async function ask(q, a, b, signal) {
  const lead = q.match(/^\s*/)[0], tail = q.slice(lead.length).match(/\s*$/)[0], r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q.trim())}&langpair=${a === 'zh' ? 'zh-CN' : a}|${b === 'zh' ? 'zh-CN' : b}`, { signal }); if (r.status === 429) throw Error('limit'); const d = await r.json(); if (+d.responseStatus === 429 || d.quotaFinished) throw Error('limit'); if (+d.responseStatus !== 200 || !d.responseData?.translatedText) throw Error('answer'); return lead + tidy(d.responseData.translatedText) + tail;
}
let job = null, result = '', lang = 'en';
function put(s, cls = '') { const o = $('out'); o.textContent = s; o.className = cls + (s.length > 160 ? ' long' : ''); o.lang = lang; o.dir = cls.includes('oops') || lang !== 'ar' ? 'ltr' : 'rtl'; }
function done(s) { result = s; put(s); $('acts').hidden = !s; $('say').hidden = !('speechSynthesis' in window); }
function offline(s, a, b) { const p = s.trim().toLowerCase().replace(/['’]/g, '’').replace(/[.!?¿¡ ]+$/, ''); const i = PHRASES[a].findIndex(x => x.toLowerCase().replace(/[.!?¿¡ ]+$/, '') === p); return i < 0 ? null : PHRASES[b][i]; }
async function run() {
  const s = $('text').value.trim(); job?.abort(); if (!s) { done(''); $('text').focus(); return; } const c = job = new AbortController(); let a = $('a').value; const b = lang = $('b').value, auto = a === 'auto'; if (auto) { a = guess(s); $('a').options[0].textContent = `Detected (${LANGS[a]})`; }
  if (a === b) { done(s); return; } const ready = offline(s, a, b); if (ready) { done(ready); return; }
  $('acts').hidden = true; put(result || 'One moment', 'wait'); $('go').disabled = true; const t = setTimeout(() => c.abort('slow'), 25000);
  try { const p = cut(s), got = []; for (const q of p) { got.push(/^\s*$/.test(q) ? q : await ask(q, a, b, c.signal)); if (job !== c) return; if (p.length > 1) put(got.join(''), 'wait'); } done(got.join('')); }
  catch (e) { if (job !== c) return; result = ''; put(e.message === 'limit' ? 'The translation service has had enough for today. Please try again tomorrow.' : navigator.onLine === false ? 'You are offline. The handy phrases below still work.' : 'The translation service did not answer. Please try again in a moment.', 'oops'); }
  finally { clearTimeout(t); if (job === c) { job = null; $('go').disabled = false; } }
}

/* ---------- buttons ---------- */
const fit = () => { $('text').classList.toggle('long', $('text').value.length > 160); $('wipe').hidden = !$('text').value; };
const opt = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; }; $('a').append(opt('auto', 'Detect language')); for (const l in LANGS) { $('a').append(opt(l, LANGS[l])); $('b').append(opt(l, LANGS[l])); } $('a').value = load('from', 'auto'); $('b').value = load('to', 'en'); if (!$('a').value) $('a').value = 'auto'; if (!$('b').value) $('b').value = 'en';
function phrases() { const own = (navigator.language || 'en').slice(0, 2), from = $('a').value !== 'auto' ? $('a').value : 'en', a = from === $('b').value ? (from === 'en' ? (PHRASES[own] && own !== 'en' ? own : 'de') : 'en') : from; $('handy').lastElementChild.replaceChildren(...PHRASES[a].map((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p; b.lang = a; b.onclick = () => { job?.abort(); job = null; $('go').disabled = false; $('text').value = p; fit(); lang = $('b').value; done(PHRASES[lang][i]); }; return b; })); }
for (const k of ['a', 'b']) $(k).onchange = () => { if (k === 'a') $('a').options[0].textContent = 'Detect language'; save(k === 'a' ? 'from' : 'to', $(k).value); phrases(); if ($('text').value.trim()) run(); };
$('go').onclick = run; $('text').oninput = fit; $('text').onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); } };
$('wipe').onclick = () => { job?.abort(); job = null; $('go').disabled = false; $('text').value = ''; fit(); done(''); $('text').focus(); };
$('swap').onclick = () => { const a = $('a').value === 'auto' ? ($('text').value.trim() ? guess($('text').value) : 'en') : $('a').value, b = $('b').value; $('a').value = b; $('b').value = a === b ? (b === 'en' ? 'de' : 'en') : a; save('from', $('a').value); save('to', $('b').value); phrases(); if (result) { const old = $('text').value; $('text').value = result; fit(); lang = $('b').value; done(old); } };
$('copy').onclick = async () => { const b = $('copy'); try { await navigator.clipboard.writeText(result); b.textContent = 'Copied'; } catch { b.textContent = 'Not copied'; } setTimeout(() => b.textContent = 'Copy', 1500); };
$('say').onclick = () => { const u = new SpeechSynthesisUtterance(result); u.lang = VOICE[lang]; const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith(lang)); if (v) u.voice = v; u.rate = .92; speechSynthesis.cancel(); speechSynthesis.speak(u); };
$('big').onclick = () => { const p = $('show').firstElementChild; p.textContent = result; p.lang = lang; p.dir = lang === 'ar' ? 'rtl' : 'ltr'; p.style.fontSize = `${Math.max(5, Math.min(22, 46 / Math.sqrt(result.length + 2)))}vmax`; $('show').classList.remove('flip'); $('show').showModal(); }; $('shut').onclick = () => $('show').close(); $('spin').onclick = () => $('show').classList.toggle('flip');
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (SR) { let r = null; const m = $('mic'); m.hidden = false; m.onclick = () => { if (r) { r.stop(); return; } r = new SR(); const a = $('a').value; r.lang = a === 'auto' ? navigator.language : VOICE[a]; r.interimResults = true; m.textContent = 'Listening'; r.onresult = e => { $('text').value = [...e.results].map(x => x[0].transcript).join(''); fit(); }; r.onerror = e => { if (e.error === 'not-allowed') { put('The microphone is switched off for this page.', 'oops'); $('acts').hidden = true; } }; r.onend = () => { r = null; m.textContent = 'Speak'; if ($('text').value.trim()) run(); }; try { r.start(); } catch { r = null; m.textContent = 'Speak'; } }; }
phrases(); fit();
}
