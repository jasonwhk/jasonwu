/* Telling the time in German. Times are minutes: 0 to 719 on the clock face, 0 to 1439 for the whole day. */
const NUM = 'null ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig einundzwanzig zweiundzwanzig dreiundzwanzig'.split(' ');
const TENS = { 20: 'zwanzig', 30: 'dreißig', 40: 'vierzig', 50: 'fünfzig' };
const num = n => NUM[n] || TENS[n] || (n % 10 ? NUM[n % 10] + 'und' : '') + TENS[n - n % 10];
const hr = h => { h = (h + 11) % 12 + 1; return h === 1 ? 'eins' : NUM[h]; };          // the hour when no "Uhr" follows
/* everyday German for a time on the clock face; way 'south' is the other Viertel system */
function say(t, way) {
  const h = Math.floor(t / 60), m = t % 60, now = hr(h), next = hr(h + 1);
  if (way === 'south' && m === 15) return 'viertel ' + next;
  if (way === 'south' && m === 45) return 'drei viertel ' + next;
  if (m === 0) return (hr(h) === 'eins' ? 'ein' : now) + ' Uhr';
  return { 5: 'fünf nach ' + now, 10: 'zehn nach ' + now, 15: 'Viertel nach ' + now, 20: 'zwanzig nach ' + now, 25: 'fünf vor halb ' + next, 30: 'halb ' + next, 35: 'fünf nach halb ' + next, 40: 'zwanzig vor ' + next, 45: 'Viertel vor ' + next, 50: 'zehn vor ' + next, 55: 'fünf vor ' + next }[m];
}
const official = t => { const h = Math.floor(t / 60), m = t % 60; return num(h) + ' Uhr' + (m ? ' ' + (m === 1 ? 'eins' : num(m)) : ''); };
const digits = t => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
/* which part of the day goes with an everyday time */
const PARTS = [[0, 'nachts'], [300, 'morgens'], [600, 'vormittags'], [780, 'nachmittags'], [1080, 'abends'], [1380, 'nachts']];
const partOf = t => PARTS.filter(p => p[0] <= t).at(-1)[1];
/* little stories: now is said first, then what happens and how far off it is */
const LATER = [['bus', 'Der Bus kommt in {} Minuten.', 'The bus comes in {} minutes. When?'], ['film', 'Der Film fängt in {} Minuten an.', 'The film starts in {} minutes. When?'], ['kuchen', 'Der Kuchen ist in {} Minuten fertig.', 'The cake is ready in {} minutes. When?'], ['oma', 'Oma kommt in {} Minuten.', 'Grandma arrives in {} minutes. When?']];
const EARLIER = [['zug', 'Der Zug ist vor {} Minuten abgefahren.', 'The train left {} minutes ago. When?'], ['wecker', 'Der Wecker hat vor {} Minuten geklingelt.', 'The alarm rang {} minutes ago. When?'], ['katze', 'Die Katze ist vor {} Minuten verschwunden.', 'The cat vanished {} minutes ago. When?']];
const GAPS = { 5: 'fünf', 10: 'zehn', 15: 'fünfzehn', 20: 'zwanzig', 30: 'dreißig', 40: 'vierzig' };
/* Levels. how: set the hands, pick the words, pick the digits, later, earlier */
const LEVELS = [
  { id: 'c1', name: 'On the hour', de: 'Volle Stunde', mins: [0], how: ['set', 'set', 'words'], teach: ['Es ist drei Uhr', 180, 'Name the hour, then say _Uhr_. One o’clock is _ein Uhr_, without the s.'] },
  { id: 'c2', name: 'Half before', de: 'Halb', mins: [30, 30, 0], how: ['set', 'set', 'words'], teach: ['Es ist halb vier', 210, 'This is the famous trap. _Halb vier_ is half way **to** four, so it’s 3:30. English looks back, German looks ahead.'] },
  { id: 'c3', name: 'Quarters', de: 'Viertel', mins: [15, 45, 30], how: ['set', 'set', 'words'], teach: ['Es ist Viertel nach drei', 195, '_nach_ is after the hour and _vor_ is before it. _Viertel nach drei_ is 3:15, _Viertel vor vier_ is 3:45.'] },
  { id: 'c4', name: 'Tens and fives', de: 'Fünf, zehn, zwanzig', mins: [5, 10, 20, 40, 50, 55], how: ['set', 'set', 'words'], teach: ['Es ist zehn vor vier', 230, 'The minutes come first: _zehn vor vier_ is ten minutes before four. _Minuten_ is left out.'] },
  { id: 'c5', name: 'Around the half', de: 'Fünf vor halb', mins: [25, 35, 25, 35, 30], how: ['set', 'set', 'words'], teach: ['Es ist fünf vor halb vier', 205, 'Near the half hour, Germans count from _halb_. First find _halb vier_ (3:30), then step back five minutes: 3:25.'] },
  { id: 'c6', name: 'All day long', de: 'Quer durch den Tag', mins: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], how: ['set', 'words'], teach: ['Es ist fünf nach halb vier', 215, 'Everything so far, mixed. The cuckoo expects no mercy and will show none.'] },
  { id: 'c7', name: 'At the station', de: 'Am Bahnhof', mins: [], how: ['rail'], teach: ['Der Zug fährt um fünfzehn Uhr dreißig', 930, 'Stations, radio and doctors use 24 hours: hour, _Uhr_, minutes. _Fünfzehn Uhr dreißig_ is 15:30, so set the hands to half past three.'] },
  { id: 'c8', name: 'Morning or evening?', de: 'Morgens oder abends', mins: [0, 15, 30, 45], how: ['digits'], teach: ['Es ist acht Uhr abends', 1200, 'In everyday talk the hours only go to twelve, so a word tells you which half of the day it is: _morgens, vormittags, nachmittags, abends, nachts_.'] },
  { id: 'c9', name: 'In ten minutes', de: 'In zehn Minuten', mins: [0, 10, 15, 20, 30, 45, 50], how: ['later'], teach: ['Es ist halb vier. Der Bus kommt in zehn Minuten.', 220, '_in_ looks ahead. Work out the time now, add the minutes, and set the hands to when it happens.'] },
  { id: 'c10', name: 'Ten minutes ago', de: 'Vor zehn Minuten', mins: [0, 10, 15, 20, 30, 45, 50], how: ['earlier'], teach: ['Es ist halb vier. Der Zug ist vor zehn Minuten abgefahren.', 200, '_vor zehn Minuten_ means ten minutes ago. Set the hands to when it happened.'] },
  { id: 'c11', name: 'The other Viertel', de: 'Drei viertel vier', mins: [15, 45, 45, 15, 30], how: ['south'], teach: ['Es ist drei viertel vier', 225, 'In much of the south and east, quarters count towards the next hour, just like _halb_. _Viertel vier_ is 3:15 and _drei viertel vier_ is 3:45.'] },
  { id: 'c12', name: 'The cuckoo’s exam', de: 'Kuckucksprüfung', mins: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], how: ['set', 'rail', 'later', 'earlier', 'digits', 'words'], teach: ['Es ist zwölf Uhr', 0, 'Twelve questions of every kind. Take a deep breath.'], n: 12 },
];
const RAIL = [365, 435, 490, 560, 615, 650, 770, 795, 820, 870, 895, 930, 945, 980, 1000, 1035, 1070, 1100, 1125, 1170, 1185, 1220, 1245, 1290, 1335, 1360, 1410, 25, 1080, 1200];
const DAY = [180, 195, 330, 420, 435, 450, 465, 480, 495, 540, 570, 600, 615, 630, 660, 675, 840, 855, 870, 900, 915, 945, 960, 990, 1020, 1035, 1110, 1140, 1155, 1170, 1185, 1200, 1230, 1245, 1260, 1290, 1320, 120, 1425];
/* every sentence the bird can say: clip name -> text */
function clips() {
  const o = {}; for (let t = 0; t < 720; t += 5) { o['t' + t] = 'Es ist ' + say(t) + '.'; if (t % 30 === 15) o['s' + t] = 'Es ist ' + say(t, 'south') + '.'; }
  for (const t of RAIL) o['r' + t] = 'Der Zug fährt um ' + official(t) + '.'; for (const t of DAY) o['d' + t] = 'Es ist ' + say(t % 720) + ' ' + partOf(t) + '.';
  for (const [k, s] of [...LATER, ...EARLIER]) for (const g in GAPS) o[k + g] = s.replace('{}', GAPS[g]); return o;
}
if (typeof module !== 'undefined') module.exports = { say, official, digits, partOf, LEVELS, RAIL, DAY, LATER, EARLIER, GAPS, clips, num };
