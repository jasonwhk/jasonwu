/* What the customers say.
   ITEMS: id -> article, singular, plural, English, price in cents. TOPS: what goes on top, no extra charge.
   An order is: name | what they say | the tray | English | how they pay
   tray: "2 brat, senf, zwiebeln" (a bag for later when it has "mit", for here when it has "hier"; without either, both are fine)
   pay: nothing = no till; "full" = all the change back; "keep" = Stimmt so; a number = Machen Sie n Euro; "card" */
const ITEMS = { brat: ['die', 'Bratwurst', 'Bratwürste', 'grilled sausage', 350], curry: ['die', 'Currywurst', 'Currywürste', 'curry sausage', 400], pommes: ['die', 'Pommes', 'Pommes', 'chips', 300], salat: ['der', 'Kartoffelsalat', 'Kartoffelsalate', 'potato salad', 250], roll: ['das', 'Brötchen', 'Brötchen', 'bread roll', 50], brezel: ['die', 'Brezel', 'Brezeln', 'pretzel', 150], wasser: ['das', 'Wasser', 'Wasser', 'water', 200], limo: ['die', 'Limo', 'Limos', 'lemonade', 250], kaffee: ['der', 'Kaffee', 'Kaffee', 'coffee', 200] };
const TOPS = { senf: ['der', 'Senf', 'mustard'], ketchup: ['der', 'Ketchup', 'ketchup'], mayo: ['die', 'Mayo', 'mayonnaise'], zwiebeln: ['die', 'Zwiebeln', 'onions'], gurken: ['die', 'Gurken', 'gherkins'], kraut: ['das', 'Sauerkraut', 'sauerkraut'] };
const DAY = (id, name, de, items, tops, teach, text) => ({ id, name, de, items: items.split(' '), tops: tops ? tops.split(' ') : [], teach, orders: text.trim().split('\n').map((l, i) => { const [who, say, tray, en, pay = ''] = l.split('|').map(x => x.trim()); return { key: id + '_' + i, who, say, want: parseTray(tray), en, pay }; }) });
function parseTray(s) { const w = { items: {}, tops: [], where: '' }; for (const p of s.split(',').map(x => x.trim()).filter(Boolean)) { if (p === 'mit' || p === 'hier') w.where = p; else if (TOPS[p]) w.tops.push(p); else { const [a, b] = p.split(' '); w.items[b || a] = b ? +a : 1; } } w.tops.sort(); return w; }
const price = items => Object.entries(items).reduce((s, [k, n]) => s + ITEMS[k][4] * n, 0);
const DAYS = [
  DAY('w1', 'First shift', 'Die erste Schicht', 'brat pommes brezel wasser kaffee', '', ['Tap what they ask for, then hand it over.', '_eine_ Bratwurst, _einen_ Kaffee, _ein_ Wasser: all of them mean one.', '_Ich hätte gern_ and _ich möchte_ are polite ways to order.', 'Stuck? “In English” helps, but it counts as a slip.'], `
fox | Guten Tag! Eine Bratwurst, bitte. | brat | Hello! One grilled sausage, please.
hen | Einen Kaffee, bitte. | kaffee | One coffee, please.
pig | Hallo! Einmal Pommes, bitte. | pommes | Hi! One portion of chips, please.
bear | Ich hätte gern eine Brezel. | brezel | I'd like a pretzel.
mouse | Ein Wasser, bitte. | wasser | One water, please.
owl | Ich möchte eine Bratwurst und einen Kaffee. | brat, kaffee | I'd like a grilled sausage and a coffee.
dog | Eine Brezel und ein Wasser, bitte. | brezel, wasser | A pretzel and a water, please.`),
  DAY('w2', 'Hungry families', 'Zahlen und Plural', 'brat pommes brezel roll wasser limo kaffee', '', ['Numbers today. _zwei Bratwürste, drei Brezeln, vier Brötchen_.', 'Drinks and chips often skip the plural: _zwei Kaffee, zwei Wasser, dreimal Pommes_.'], `
fox | Zwei Bratwürste, bitte. | 2 brat | Two grilled sausages, please.
bear | Vier Brötchen und einen Kaffee, bitte. | 4 roll, kaffee | Four rolls and a coffee, please.
pig | Dreimal Pommes und drei Limos. | 3 pommes, 3 limo | Three portions of chips and three lemonades.
hen | Ich hätte gern drei Brezeln und zwei Wasser. | 3 brezel, 2 wasser | I'd like three pretzels and two waters.
mouse | Fünf Brötchen, bitte. Wir sind eine große Familie. | 5 roll | Five rolls, please. We're a big family.
owl | Zwei Kaffee und eine Brezel, bitte. | 2 kaffee, brezel | Two coffees and one pretzel, please.
dog | Vier Bratwürste! Und eine Limo. | 4 brat, limo | Four grilled sausages! And a lemonade.`),
  DAY('w3', 'With or without', 'Mit und ohne', 'brat curry pommes roll limo wasser', 'senf ketchup mayo zwiebeln', ['_mit_ means with and _ohne_ means without.', '_Pommes rot-weiß_ comes with both ketchup (red) and mayonnaise (white).', '_mit allem_ means with everything you have on top.'], `
fox | Eine Bratwurst mit Senf, bitte. | brat, senf | A grilled sausage with mustard, please.
pig | Einmal Pommes mit Mayo. | pommes, mayo | Chips with mayonnaise.
hen | Eine Bratwurst ohne Senf, aber mit Ketchup. | brat, ketchup | A grilled sausage without mustard, but with ketchup.
bear | Zwei Currywürste mit Zwiebeln, bitte. | 2 curry, zwiebeln | Two curry sausages with onions, please.
dog | Pommes rot-weiß, bitte. | pommes, ketchup, mayo | Chips with ketchup and mayonnaise, please.
mouse | Ein Brötchen mit Senf. Ohne Wurst. | roll, senf | A roll with mustard. No sausage.
owl | Eine Bratwurst mit allem, bitte. Und ein Wasser. | brat, senf, ketchup, mayo, zwiebeln, wasser | A grilled sausage with everything, please. And a water.`),
  DAY('w4', 'Keep the change', 'Stimmt so!', 'brat curry pommes brezel limo kaffee', 'senf ketchup mayo', ['Now they pay. Germans often say the total they want to pay, tip included.', '_Stimmt so_ means keep the change, so give nothing back.', '_Machen Sie fünf Euro_ means take five in all, and give back the rest.'], `
fox | Eine Bratwurst mit Senf, bitte. | brat, senf | A grilled sausage with mustard, please. | full
hen | Einen Kaffee und eine Brezel, bitte. | kaffee, brezel | A coffee and a pretzel, please. | keep
bear | Eine Currywurst mit Pommes, bitte. | curry, pommes | A curry sausage with chips, please. | 8
pig | Zweimal Pommes mit Ketchup. | 2 pommes, ketchup | Two portions of chips with ketchup. | full
owl | Zwei Bratwürste und zwei Limos, bitte. | 2 brat, 2 limo | Two grilled sausages and two lemonades, please. | 13
dog | Eine Limo, bitte. | limo | A lemonade, please. | 3
mouse | Drei Brezeln, bitte. | 3 brezel | Three pretzels, please. | card`),
  DAY('w5', 'For here or to go?', 'Zum Mitnehmen', 'brat curry pommes salat brezel limo kaffee', 'senf ketchup mayo zwiebeln', ['_zum Mitnehmen_ is to go, so it needs a bag.', '_zum Hieressen_, _für hier_ and _ich esse hier_ mean a tray.'], `
owl | Eine Currywurst zum Hieressen, bitte. | curry, hier | A curry sausage to eat here, please. | full
fox | Zwei Brezeln zum Mitnehmen, bitte. | 2 brezel, mit | Two pretzels to go, please. | keep
pig | Einmal Kartoffelsalat und eine Bratwurst mit Senf. Ich esse hier. | salat, brat, senf, hier | One potato salad and a grilled sausage with mustard. I'm eating here. | 7
mouse | Einen Kaffee, bitte. Ich nehme ihn mit. | kaffee, mit | A coffee, please. I'm taking it with me. | full
bear | Dreimal Pommes mit Mayo, alles zum Mitnehmen. | 3 pommes, mayo, mit | Three portions of chips with mayonnaise, all to go. | 10
hen | Eine Limo und eine Bratwurst ohne alles. Für hier, bitte. | limo, brat, hier | A lemonade and a plain grilled sausage. For here, please. | card
dog | Packen Sie mir bitte vier Bratwürste mit Zwiebeln ein! | 4 brat, zwiebeln, mit | Please wrap up four grilled sausages with onions for me! | 15`),
  DAY('w6', 'Ordering for everyone', 'Für mich, für dich', 'brat curry pommes salat brezel wasser limo kaffee', 'senf ketchup mayo gurken', ['Listen for _für mich, für meine Frau, für die Kinder_, and add it all up.', '_auch_ means also, and _noch_ often adds one more thing.'], `
bear | Für mich eine Currywurst und für meine Frau einen Kaffee, bitte. | curry, kaffee | A curry sausage for me and a coffee for my wife, please. | full
hen | Meine Tochter möchte Pommes, mein Sohn auch. Und ich nehme ein Wasser. | 2 pommes, wasser | My daughter would like chips, and so would my son. And I'll have a water. | 9
fox | Eine Bratwurst mit Gurken für mich. Mein Freund nimmt nur eine Limo. | brat, gurken, limo | A grilled sausage with gherkins for me. My friend is only having a lemonade. | full
pig | Für die Kinder drei Brezeln, und für mich noch einen Kartoffelsalat. | 3 brezel, salat | Three pretzels for the children, and a potato salad for me too. | keep
owl | Mein Mann hätte gern eine Bratwurst mit Senf. Ich trinke nur einen Kaffee. | brat, senf, kaffee | My husband would like a grilled sausage with mustard. I'm only having a coffee. | 6
mouse | Wir sind zu dritt. Jeder bekommt eine Limo. | 3 limo | There are three of us. Everyone gets a lemonade. | full
dog | Zwei Currywürste für uns, und für den Hund da ein Wasser. | 2 curry, wasser | Two curry sausages for us, and a water for that dog there. | 11`),
  DAY('w7', 'Second thoughts', 'Doch lieber …', 'brat curry pommes salat roll limo wasser kaffee', 'senf ketchup mayo zwiebeln kraut', ['Wait for the end of the sentence. People change their minds.', '_doch lieber_ means "on second thoughts", and _statt_ means instead of.'], `
mouse | Einen Kaffee, bitte. Nein, doch lieber eine Limo. | limo | A coffee, please. No, a lemonade after all. | full
bear | Drei Bratwürste mit Senf. Ach nein, vier! | 4 brat, senf | Three grilled sausages with mustard. Oh no, four! | keep
hen | Eine Currywurst mit Kartoffelsalat statt Pommes, bitte. | curry, salat | A curry sausage with potato salad instead of chips, please. | 7
fox | Bratwurst mit Sauerkraut. Und kein Brötchen, sondern Pommes. | brat, kraut, pommes | Grilled sausage with sauerkraut. And not a roll, but chips. | full
pig | Zweimal Pommes mit Mayo. Oder warten Sie, lieber mit Ketchup. | 2 pommes, ketchup | Two portions of chips with mayonnaise. Or wait, with ketchup instead. | 7
owl | Ich wollte eigentlich eine Bratwurst, aber ich nehme doch die Currywurst. | curry | I actually wanted a grilled sausage, but I'll take the curry sausage after all. | full
dog | Zwei Wasser und eine Bratwurst. Moment, nur ein Wasser, aber zwei Bratwürste! | wasser, 2 brat | Two waters and a grilled sausage. Hang on, only one water, but two sausages! | 10`),
  DAY('w8', 'Fussy eaters', 'Kein, nicht, außer', 'brat curry pommes salat roll wasser limo', 'senf ketchup mayo zwiebeln gurken kraut', ['_alles außer Senf_ means everything except mustard.', '_weder … noch_ means neither … nor.', '_vertragen_ means a food agrees with you: _Ich vertrage keine Zwiebeln._'], `
hen | Eine Bratwurst mit allem, nur keine Zwiebeln, bitte. | brat, senf, ketchup, mayo, gurken, kraut | A grilled sausage with everything, just no onions, please. | full
bear | Eine Currywurst mit allem außer Sauerkraut. | curry, senf, ketchup, mayo, zwiebeln, gurken | A curry sausage with everything except sauerkraut. | keep
mouse | Pommes, aber weder Ketchup noch Mayo, bitte. | pommes | Chips, but neither ketchup nor mayonnaise, please. | full
owl | Ich esse kein Fleisch. Einen Kartoffelsalat mit Gurken und ein Brötchen. | salat, gurken, roll | I don't eat meat. A potato salad with gherkins, and a roll. | 4
pig | Bratwurst mit Senf und Sauerkraut. Zwiebeln vertrage ich nicht. | brat, senf, kraut | Grilled sausage with mustard and sauerkraut. Onions don't agree with me. | 4
fox | Zwei Bratwürste, beide mit Gurken, und bitte nichts anderes drauf. | 2 brat, gurken | Two grilled sausages, both with gherkins, and please nothing else on them. | full
dog | Keine Limo, kein Wasser, kein Brötchen. Nur Wurst! Drei Currywürste! | 3 curry | No lemonade, no water, no roll. Just sausage! Three curry sausages! | 15`),
  DAY('w9', 'Do the sums', 'Doppelt und halb', 'brat curry pommes roll brezel limo kaffee', 'senf ketchup zwiebeln', ['_das Gleiche_ means the same again, so remember the customer before.', '_ein halbes Dutzend_ is six, and _doppelt so viele_ is twice as many.', '_je_ or _jeweils_ means each.'], `
bear | Ein halbes Dutzend Brötchen und eine Limo, bitte. | 6 roll, limo | Half a dozen rolls and a lemonade, please. | full
fox | Zwei Bratwürste mit Senf, bitte. | 2 brat, senf | Two grilled sausages with mustard, please. | keep
pig | Das Gleiche wie der Herr vor mir, aber mit Ketchup statt Senf. | 2 brat, ketchup | The same as the gentleman before me, but with ketchup instead of mustard. | 8
hen | Zwei Brezeln und doppelt so viele Limos, bitte. | 2 brezel, 4 limo | Two pretzels and twice as many lemonades, please. | full
owl | Für uns beide je eine Currywurst und zusammen einmal Pommes. | 2 curry, pommes | A curry sausage each for the two of us, and one portion of chips to share. | 12
mouse | Genau das Gleiche, aber ohne Pommes. | 2 curry | Exactly the same, but without the chips. | full
dog | Fünf Bratwürste. Drei davon sind für mich, der Rest ist auch für mich. | 5 brat | Five grilled sausages. Three of them are for me, and the rest are for me too. | 20`),
  DAY('w10', 'The town fair', 'Das Volksfest', 'brat curry pommes salat roll brezel wasser limo kaffee', 'senf ketchup mayo zwiebeln gurken kraut', ['Everyone is in town today. A roll is a _Brötchen_ in the north, a _Semmel_ in Bavaria and a _Schrippe_ in Berlin.', 'In the south a pretzel is often a _Breze_, and _heuer_ means this year.', 'A _Schorle_ or a _Radler_? Not here. Listen for what they take instead.'], `
bear | Grüß Gott! Zwei Semmeln und eine Breze, bitte. Zum Mitnehmen. | 2 roll, brezel, mit | Hello! Two rolls and a pretzel, please. To go. | full
fox | Tach! Eine Currywurst mit Schrippe, aber ohne Zwiebeln. | curry, roll | Hi! A curry sausage with a roll, but no onions. | 5
hen | Moin! Haben Sie Schorle? Nein? Dann nehme ich zwei Wasser und einmal Pommes. | 2 wasser, pommes | Hello! Do you have spritzer? No? Then I'll have two waters and one chips. | keep
owl | Wenn Sie noch Kartoffelsalat haben, nehme ich zwei. Sonst nichts, danke. | 2 salat | If you still have potato salad, I'll take two. Nothing else, thanks. | full
pig | Könnten Sie mir drei Bratwürste mit Sauerkraut einpacken? Senf habe ich zu Hause. | 3 brat, kraut, mit | Could you wrap up three grilled sausages with sauerkraut for me? I have mustard at home. | 12
mouse | Ich nehme das, was auch die Eule hatte, und dazu einen Kaffee. | 2 salat, kaffee | I'll take what the owl had, and a coffee with it. | 8
dog | Ich bin auf Diät. Deshalb nur zwei Currywürste, zweimal Pommes und ein Wasser. | 2 curry, 2 pommes, wasser | I'm on a diet. So just two curry sausages, two portions of chips and a water. | 20`),
];
const TILL = { full: ['Bitte schön!', 'Here you are!'], keep: ['Stimmt so!', 'Keep the change!'], card: ['Mit Karte, bitte.', 'By card, please.'] };
const EURO = { 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 7: 'sieben', 8: 'acht', 9: 'neun', 10: 'zehn', 11: 'elf', 12: 'zwölf', 13: 'dreizehn', 14: 'vierzehn', 15: 'fünfzehn', 20: 'zwanzig' };
const tillText = pay => TILL[pay] || [`Machen Sie ${EURO[pay]} Euro.`, `Take ${pay} euros.`];
/* the note they hand over, and what they should get back, in cents */
function bill(o) { const p = price(o.want.items); if (o.pay === 'card') return { p, note: 0, back: 0 }; const due = +o.pay ? o.pay * 100 : p, note = [500, 1000, 2000, 5000].find(n => n > due || (n === due && o.pay !== 'full')); return { p, note, back: o.pay === 'keep' ? 0 : note - due }; }
const THANKS = { ok0: 'Danke schön!', ok1: 'Super, vielen Dank!', ok2: 'Lecker!', ok3: 'Tschüss, schönen Tag noch!', no0: 'Moment, das stimmt nicht.', no1: 'Nein, das habe ich nicht bestellt.', no2: 'Da fehlt noch etwas.', back: 'Das Rückgeld stimmt nicht.' };
const WHO = { fox: ['Herr Fuchs', 'm', 1.04], bear: ['Herr Bär', 'm', .9], pig: ['Herr Ferkel', 'm', 1.1], dog: ['Waldi', 'm', .98], hen: ['Frau Henne', 'f', 1.05], mouse: ['Frau Maus', 'f', 1.14], owl: ['Frau Eule', 'f', .95] };
function clips() { const o = {}; for (const d of DAYS) for (const r of d.orders) { o[r.key] = [r.say, WHO[r.who][1]]; if (r.pay) o[`p${r.pay}_${WHO[r.who][1]}`] = [tillText(r.pay)[0], WHO[r.who][1]]; } for (const k in THANKS) for (const v of 'mf') o[k + '_' + v] = [THANKS[k], v]; return o; }
if (typeof module !== 'undefined') module.exports = { ITEMS, TOPS, DAYS, WHO, THANKS, clips, bill, price, tillText };
