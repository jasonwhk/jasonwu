/* Words and endless drills. DRILLS[name](r) makes one exercise line in the lesson format (see lessons/a1.js).
   r is a random helper: r.pick(list), r.n(max), r.chance(p), r.some(list, n).
   Nouns:  article word|plural|English|kind|genitive    kind: p person or animal, o thing, f food without an article, x other
   Verbs:  infinitive|du|er, sie|simple past|participle|ist or hat|rest of a sentence|English */
const WORDS = {};
WORDS.nouns = `der Mann|Männer|man|p|Mannes
der Freund|Freunde|friend|p|Freundes
der Bruder|Brüder|brother|p|Bruders
der Vater|Väter|father|p|Vaters
der Sohn|Söhne|son|p|Sohnes
der Lehrer|Lehrer|teacher|p|Lehrers
der Arzt|Ärzte|doctor|p|Arztes
der Gast|Gäste|guest|p|Gastes
der Chef|Chefs|boss|p|Chefs
der Hund|Hunde|dog|p|Hundes
der Vogel|Vögel|bird|p|Vogels
der Nachbar|Nachbarn|neighbour|x
der Koch|Köche|cook|p|Kochs
der Tisch|Tische|table|o|Tisches
der Stuhl|Stühle|chair|o|Stuhls
der Schrank|Schränke|cupboard|o|Schranks
der Schlüssel|Schlüssel|key|o|Schlüssels
der Koffer|Koffer|suitcase|o|Koffers
der Mantel|Mäntel|coat|o|Mantels
der Hut|Hüte|hat|o|Hutes
der Schuh|Schuhe|shoe|o|Schuhs
der Ball|Bälle|ball|o|Balls
der Teller|Teller|plate|o|Tellers
der Löffel|Löffel|spoon|o|Löffels
der Brief|Briefe|letter|o|Briefes
der Computer|Computer|computer|o|Computers
der Teppich|Teppiche|carpet|o|Teppichs
der Spiegel|Spiegel|mirror|o|Spiegels
der Rucksack|Rucksäcke|backpack|o|Rucksacks
der Bus|Busse|bus|x
der Zug|Züge|train|x
der Baum|Bäume|tree|o|Baumes
der Berg|Berge|mountain|x
der Fluss|Flüsse|river|x
der See|Seen|lake|x
der Park|Parks|park|x
der Garten|Gärten|garden|x
der Wald|Wälder|forest|x
der Bahnhof|Bahnhöfe|train station|x
der Flughafen|Flughäfen|airport|x
der Markt|Märkte|market|x
der Film|Filme|film|x
der Kurs|Kurse|course|x
der Tag|Tage|day|x
der Abend|Abende|evening|x
der Monat|Monate|month|x
der Apfel|Äpfel|apple|x
der Kuchen|Kuchen|cake|x
der Kaffee|–|coffee|f
der Tee|–|tea|f
der Wein|–|wine|f
der Käse|–|cheese|f
der Fisch|Fische|fish|x
der Kopf|Köpfe|head|x
der Arm|Arme|arm|x
der Fuß|Füße|foot|x
der Zahn|Zähne|tooth|x
der Traum|Träume|dream|x
der Plan|Pläne|plan|x
der Fehler|Fehler|mistake|x
der Preis|Preise|price|x
der Platz|Plätze|seat, square|x
die Frau|Frauen|woman|p|Frau
die Freundin|Freundinnen|(female) friend|p|Freundin
die Schwester|Schwestern|sister|p|Schwester
die Mutter|Mütter|mother|p|Mutter
die Tochter|Töchter|daughter|p|Tochter
die Lehrerin|Lehrerinnen|(female) teacher|p|Lehrerin
die Ärztin|Ärztinnen|(female) doctor|p|Ärztin
die Katze|Katzen|cat|p|Katze
die Maus|Mäuse|mouse|p|Maus
die Kuh|Kühe|cow|p|Kuh
die Lampe|Lampen|lamp|o|Lampe
die Tasche|Taschen|bag|o|Tasche
die Uhr|Uhren|clock|o|Uhr
die Jacke|Jacken|jacket|o|Jacke
die Hose|Hosen|pair of trousers|x
die Brille|Brillen|pair of glasses|x
die Tür|Türen|door|o|Tür
die Tasse|Tassen|cup|o|Tasse
die Flasche|Flaschen|bottle|o|Flasche
die Gabel|Gabeln|fork|o|Gabel
die Blume|Blumen|flower|o|Blume
die Gitarre|Gitarren|guitar|o|Gitarre
die Kamera|Kameras|camera|o|Kamera
die Decke|Decken|blanket|o|Decke
die Zeitung|Zeitungen|newspaper|o|Zeitung
die Karte|Karten|card, map|x
die Wohnung|Wohnungen|flat|x
die Küche|Küchen|kitchen|x
die Schule|Schulen|school|x
die Stadt|Städte|town|x
die Straße|Straßen|street|x
die Brücke|Brücken|bridge|x
die Bank|Banken|bank (for money)|x
die Kirche|Kirchen|church|x
die Garage|Garagen|garage|x
die Straßenbahn|Straßenbahnen|tram|x
die Arbeit|Arbeiten|work|x
die Reise|Reisen|journey|x
die Woche|Wochen|week|x
die Stunde|Stunden|hour|x
die Nacht|Nächte|night|x
die Frage|Fragen|question|x
die Antwort|Antworten|answer|x
die Idee|Ideen|idea|x
die Geschichte|Geschichten|story|x
die Prüfung|Prüfungen|exam|x
die Sprache|Sprachen|language|x
die Hand|Hände|hand|x
die Nase|Nasen|nose|x
die Milch|–|milk|f
die Butter|–|butter|f
die Schokolade|–|chocolate|f
die Wurst|Würste|sausage|x
die Kartoffel|Kartoffeln|potato|x
die Tomate|Tomaten|tomato|x
die Rechnung|Rechnungen|bill|x
die Krankheit|Krankheiten|illness|x
die Möglichkeit|Möglichkeiten|possibility|x
die Freundschaft|Freundschaften|friendship|x
die Sonne|Sonnen|sun|x
das Kind|Kinder|child|p|Kindes
das Mädchen|Mädchen|girl|p|Mädchens
das Baby|Babys|baby|p|Babys
das Pferd|Pferde|horse|p|Pferdes
das Huhn|Hühner|chicken|p|Huhns
das Schwein|Schweine|pig|p|Schweins
das Buch|Bücher|book|o|Buches
das Heft|Hefte|exercise book|o|Heftes
das Bild|Bilder|picture|o|Bildes
das Glas|Gläser|glass|o|Glases
das Messer|Messer|knife|o|Messers
das Bett|Betten|bed|o|Bettes
das Regal|Regale|shelf|o|Regals
das Sofa|Sofas|sofa|o|Sofas
das Kleid|Kleider|dress|o|Kleides
das Hemd|Hemden|shirt|o|Hemdes
das Handy|Handys|mobile phone|o|Handys
das Radio|Radios|radio|o|Radios
das Auto|Autos|car|o|Autos
das Fahrrad|Fahrräder|bicycle|o|Fahrrads
das Boot|Boote|boat|o|Bootes
das Haus|Häuser|house|o|Hauses
das Fenster|Fenster|window|o|Fensters
das Zimmer|Zimmer|room|x
das Dach|Dächer|roof|o|Daches
das Dorf|Dörfer|village|x
das Land|Länder|country|x
das Hotel|Hotels|hotel|x
das Restaurant|Restaurants|restaurant|x
das Museum|Museen|museum|x
das Kino|Kinos|cinema|x
das Büro|Büros|office|x
das Krankenhaus|Krankenhäuser|hospital|x
das Geschäft|Geschäfte|shop|x
das Geschenk|Geschenke|present|x
das Spiel|Spiele|game|x
das Lied|Lieder|song|x
das Konzert|Konzerte|concert|x
das Jahr|Jahre|year|x
das Problem|Probleme|problem|x
das Gespräch|Gespräche|conversation|x
das Auge|Augen|eye|x
das Ohr|Ohren|ear|x
das Bein|Beine|leg|x
das Ei|Eier|egg|x
das Brötchen|Brötchen|bread roll|x
das Wasser|–|water|f
das Bier|–|beer|f
das Brot|–|bread|f
das Fleisch|–|meat|f
das Obst|–|fruit|f
das Gemüse|–|vegetables|f`.split('\n').map(l => { const [w, pl, en, k, gen] = l.split('|'), [art, n] = w.split(' '); return { art, n, pl: pl === '–' ? null : pl, en, k, gen }; });

WORDS.verbs = `machen|machst|macht|machte|gemacht|hat|eine Pause|to take a break
kaufen|kaufst|kauft|kaufte|gekauft|hat|Brot|to buy bread
kochen|kochst|kocht|kochte|gekocht|hat|eine Suppe|to cook a soup
lernen|lernst|lernt|lernte|gelernt|hat|Deutsch|to learn German
spielen|spielst|spielt|spielte|gespielt|hat|Karten|to play cards
hören|hörst|hört|hörte|gehört|hat|Musik|to listen to music
wohnen|wohnst|wohnt|wohnte|gewohnt|hat|in Köln|to live in Cologne
suchen|suchst|sucht|suchte|gesucht|hat|den Schlüssel|to look for the key
fragen|fragst|fragt|fragte|gefragt|hat|den Lehrer|to ask the teacher
sagen|sagst|sagt|sagte|gesagt|hat|die Wahrheit|to tell the truth
tanzen|tanzt|tanzt|tanzte|getanzt|hat|im Garten|to dance in the garden
putzen|putzt|putzt|putzte|geputzt|hat|das Bad|to clean the bathroom
arbeiten|arbeitest|arbeitet|arbeitete|gearbeitet|hat|zu Hause|to work at home
warten|wartest|wartet|wartete|gewartet|hat|auf den Bus|to wait for the bus
antworten|antwortest|antwortet|antwortete|geantwortet|hat|dem Chef|to answer the boss
öffnen|öffnest|öffnet|öffnete|geöffnet|hat|das Fenster|to open the window
zeigen|zeigst|zeigt|zeigte|gezeigt|hat|den Weg|to show the way
lachen|lachst|lacht|lachte|gelacht|hat|über den Witz|to laugh at the joke
bezahlen|bezahlst|bezahlt|bezahlte|bezahlt|hat|die Rechnung|to pay the bill
besuchen|besuchst|besucht|besuchte|besucht|hat|die Großeltern|to visit the grandparents
erzählen|erzählst|erzählt|erzählte|erzählt|hat|eine Geschichte|to tell a story
reparieren|reparierst|repariert|reparierte|repariert|hat|das Fahrrad|to repair the bike
telefonieren|telefonierst|telefoniert|telefonierte|telefoniert|hat|mit Anna|to be on the phone with Anna
reisen|reist|reist|reiste|gereist|ist|nach Italien|to travel to Italy
essen|isst|isst|aß|gegessen|hat|einen Apfel|to eat an apple
trinken|trinkst|trinkt|trank|getrunken|hat|ein Glas Wasser|to drink a glass of water
lesen|liest|liest|las|gelesen|hat|die Zeitung|to read the newspaper
sehen|siehst|sieht|sah|gesehen|hat|den Film|to see the film
geben|gibst|gibt|gab|gegeben|hat|dem Kind ein Eis|to give the child an ice cream
nehmen|nimmst|nimmt|nahm|genommen|hat|den Zug|to take the train
sprechen|sprichst|spricht|sprach|gesprochen|hat|mit dem Arzt|to speak to the doctor
helfen|hilfst|hilft|half|geholfen|hat|dem Nachbarn|to help the neighbour
treffen|triffst|trifft|traf|getroffen|hat|einen Freund|to meet a friend
vergessen|vergisst|vergisst|vergaß|vergessen|hat|den Termin|to forget the appointment
werfen|wirfst|wirft|warf|geworfen|hat|den Ball|to throw the ball
schlafen|schläfst|schläft|schlief|geschlafen|hat|sehr gut|to sleep very well
tragen|trägst|trägt|trug|getragen|hat|den Koffer|to carry the suitcase
waschen|wäschst|wäscht|wusch|gewaschen|hat|das Auto|to wash the car
schreiben|schreibst|schreibt|schrieb|geschrieben|hat|einen Brief|to write a letter
finden|findest|findet|fand|gefunden|hat|den Weg|to find the way
singen|singst|singt|sang|gesungen|hat|ein Lied|to sing a song
schwimmen|schwimmst|schwimmt|schwamm|geschwommen|ist|im See|to swim in the lake
beginnen|beginnst|beginnt|begann|begonnen|hat|mit der Arbeit|to start work
gewinnen|gewinnst|gewinnt|gewann|gewonnen|hat|das Spiel|to win the game
verlieren|verlierst|verliert|verlor|verloren|hat|die Tasche|to lose the bag
verstehen|verstehst|versteht|verstand|verstanden|hat|die Frage|to understand the question
bringen|bringst|bringt|brachte|gebracht|hat|einen Kuchen|to bring a cake
denken|denkst|denkt|dachte|gedacht|hat|an Anna|to think of Anna
kennen|kennst|kennt|kannte|gekannt|hat|die Stadt|to know the town
bekommen|bekommst|bekommt|bekam|bekommen|hat|ein Geschenk|to get a present
sitzen|sitzt|sitzt|saß|gesessen|hat|auf dem Sofa|to sit on the sofa
stehen|stehst|steht|stand|gestanden|hat|vor der Tür|to stand outside the door
gehen|gehst|geht|ging|gegangen|ist|nach Hause|to go home
kommen|kommst|kommt|kam|gekommen|ist|aus der Schule|to come out of school
fahren|fährst|fährt|fuhr|gefahren|ist|nach Berlin|to go to Berlin
laufen|läufst|läuft|lief|gelaufen|ist|durch den Wald|to run through the forest
fliegen|fliegst|fliegt|flog|geflogen|ist|nach Spanien|to fly to Spain
bleiben|bleibst|bleibt|blieb|geblieben|ist|im Bett|to stay in bed
fallen|fällst|fällt|fiel|gefallen|ist|vom Stuhl|to fall off the chair
springen|springst|springt|sprang|gesprungen|ist|ins Wasser|to jump into the water
steigen|steigst|steigt|stieg|gestiegen|ist|auf den Berg|to climb the mountain`.split('\n').map(l => { const [inf, du, er, past, part, aux, rest, en] = l.split('|'); return { inf, du, er, past, part, aux, rest, en }; });

/* only for participles: infinitive|participle|ist or hat|rest|English */
WORDS.split = `aufstehen|aufgestanden|ist|um sieben Uhr|to get up at seven
einkaufen|eingekauft|hat|im Supermarkt|to shop at the supermarket
anrufen|angerufen|hat|den Arzt|to call the doctor
einschlafen|eingeschlafen|ist|auf dem Sofa|to fall asleep on the sofa
ankommen|angekommen|ist|in Berlin|to arrive in Berlin
aufmachen|aufgemacht|hat|die Tür|to open the door
fernsehen|ferngesehen|hat|bis Mitternacht|to watch TV until midnight
umziehen|umgezogen|ist|nach Wien|to move to Vienna
aufräumen|aufgeräumt|hat|das Zimmer|to tidy the room
einladen|eingeladen|hat|die Nachbarn|to invite the neighbours
aussteigen|ausgestiegen|ist|am Bahnhof|to get off at the station
mitbringen|mitgebracht|hat|einen Salat|to bring along a salad
abfahren|abgefahren|ist|um neun Uhr|to leave at nine
wegwerfen|weggeworfen|hat|die alte Zeitung|to throw away the old newspaper`.split('\n').map(l => { const [inf, part, aux, rest, en] = l.split('|'); return { inf, part, aux, rest, en }; });

/* infinitive: ich/er, du, wir/sie, ihr */
WORDS.modal = {
  now: { können: 'kann kannst können könnt', müssen: 'muss musst müssen müsst', wollen: 'will willst wollen wollt', dürfen: 'darf darfst dürfen dürft', sollen: 'soll sollst sollen sollt', möchten: 'möchte möchtest möchten möchtet' },
  past: { sein: 'war warst waren wart', haben: 'hatte hattest hatten hattet', können: 'konnte konntest konnten konntet', müssen: 'musste musstest mussten musstet', wollen: 'wollte wolltest wollten wolltet', dürfen: 'durfte durftest durften durftet' },
  konj: { sein: 'wäre wärst wären wärt', haben: 'hätte hättest hätten hättet', können: 'könnte könntest könnten könntet', müssen: 'müsste müsstest müssten müsstet', werden: 'würde würdest würden würdet' },
};
WORDS.adj = 'alt=old klein=small groß=big schön=beautiful neu=new'.split(' ').map(x => x.split('='));
WORDS.foodAdj = 'gut=good deutsch=German italienisch=Italian französisch=French billig=cheap'.split(' ').map(x => x.split('='));
WORDS.comp = `klein|kleiner|kleinsten|small
schnell|schneller|schnellsten|fast
schön|schöner|schönsten|beautiful
billig|billiger|billigsten|cheap
leicht|leichter|leichtesten|light, easy
schwer|schwerer|schwersten|heavy, difficult
teuer|teurer|teuersten|expensive
dunkel|dunkler|dunkelsten|dark
alt|älter|ältesten|old
jung|jünger|jüngsten|young
groß|größer|größten|big
lang|länger|längsten|long
kurz|kürzer|kürzesten|short
warm|wärmer|wärmsten|warm
kalt|kälter|kältesten|cold
stark|stärker|stärksten|strong
gut|besser|besten|good
hoch|höher|höchsten|high`.split('\n').map(l => l.split('|'));

const DRILLS = (() => {
  const uml = s => s.replace(/(a|o|u)(?!.*[aou])/, c => ({ a: 'ä', o: 'ö', u: 'ü' })[c]).replace('äü', 'äu');
  const uniq = a => [...new Set(a)];
  // a gap with the right answer first and up to three wrong ones; sometimes typed instead
  const gap = (r, right, wrong, hint, typed = .35) => hint && r.chance(typed) ? `[${right}<${hint}>]` : `{${[right, ...r.some(uniq(wrong).filter(w => w && w !== right), 3)].join('|')}}`;
  const stem = v => v.inf.replace(/(e)?n$/, '');
  const needE = s => /[td]$|[^aeiouhlrn]n$/.test(s);
  const form = (v, p) => { const s = stem(v); return p === 'ich' ? s + 'e' : p === 'du' ? v.du : p === 'er' ? v.er : p === 'ihr' ? s + (needE(s) ? 'et' : 't') : v.inf; };
  const past = (v, p) => { const s = v.past; return p === 'ich' || p === 'er' ? s : s + (s.endsWith('e') ? 'n' : 'en'); };
  const WHO = { ich: ['ich'], du: ['du'], er: ['er', 'sie', 'mein Bruder', 'Anna'], wir: ['wir'], ihr: ['ihr'], sie: ['meine Eltern', 'die Kinder'] };
  const who = (r, ps) => { const p = r.pick(ps); return [p, r.pick(WHO[p])]; };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const nouns = k => WORDS.nouns.filter(n => k.includes(n.k));
  const thing = n => n.k === 'o' || /^(Hund|Vogel|Katze|Maus|Kuh|Pferd|Huhn|Schwein|Baby)$/.test(n.n);
  const by = w => WORDS.nouns.find(n => n.n === w);
  const DER = { nom: { der: 'der', die: 'die', das: 'das' }, akk: { der: 'den', die: 'die', das: 'das' }, dat: { der: 'dem', die: 'der', das: 'dem' }, gen: { der: 'des', die: 'der', das: 'des' } };
  const EIN = { nom: { der: 'ein', die: 'eine', das: 'ein' }, akk: { der: 'einen', die: 'eine', das: 'ein' }, dat: { der: 'einem', die: 'einer', das: 'einem' } };
  const ALL = ['der', 'die', 'das', 'den', 'dem', 'des'], EINS = ['ein', 'eine', 'einen', 'einem', 'einer'];
  const datPl = n => /[ns]$/.test(n.pl) ? n.pl : n.pl + 'n';
  const artOf = (r, c, n) => r.chance(.7) || c === 'gen' ? gap(r, DER[c][n.art], ALL, n.art) : gap(r, EIN[c][n.art], EINS, n.art + ', ein');
  const isEin = s => /ein/.test(s.replace(/<.*>/, ''));
  const note = n => ` # ${n.art} ${n.n}`;
  const a = en => en.startsWith('(') ? 'a ' + en : (/^[aeiou]/.test(en) ? 'an ' : 'a ') + en;

  const verb = {
    'praes-reg': r => praes(r, WORDS.verbs.filter(v => v.er === form(v, 'ihr'))),
    'praes-irr': r => praes(r, WORDS.verbs.filter(v => v.er !== form(v, 'ihr')), ['du', 'er', 'er', 'ihr', 'ich']),
    praet: r => { const v = r.pick(WORDS.verbs), [p, w] = who(r, ['ich', 'er', 'er', 'wir', 'sie']), s = stem(v), right = past(v, p);
      return `? Gestern ${gap(r, right, [s + (needE(s) ? 'ete' : 'te'), past(v, 'wir'), past(v, 'er'), form(v, p === 'sie' ? 'wir' : p), v.part], v.inf)} ${w} ${v.rest}. = ${v.inf}: ${v.en} # ${v.inf}, er ${v.past}`; },
    konj1: r => { const v = r.pick(WORDS.verbs), s = stem(v) + 'e'; return `? Er sagt, sie ${gap(r, s, [v.er, v.du, v.inf], v.inf)} ${v.rest}. = ${v.inf}: ${v.en} (reported speech) # Stem + e: sie ${s}`; },
    modal: r => mod(r, WORDS.modal.now, { können: ['heute nicht kommen', "can't come today"], müssen: ['jetzt nach Hause gehen', 'have to go home now'], wollen: ['einen Film sehen', 'want to watch a film'], dürfen: ['hier nicht parken', "aren't allowed to park here"], sollen: ['leise sein', 'are supposed to be quiet'], möchten: ['ein Eis essen', 'would like to eat an ice cream'] }),
    'praet-modal': r => mod(r, WORDS.modal.past, { sein: ['krank', 'were ill'], haben: ['keine Zeit', 'had no time'], können: ['nicht schlafen', "couldn't sleep"], müssen: ['lange warten', 'had to wait a long time'], wollen: ['ins Kino gehen', 'wanted to go to the cinema'], dürfen: ['nicht fernsehen', "weren't allowed to watch TV"] }, 'Gestern '),
    konj2: r => mod(r, WORDS.modal.konj, { sein: ['jetzt gern am Meer', 'would like to be by the sea now'], haben: ['gern mehr Zeit', 'would like to have more time'], können: ['auch später kommen', 'could come later too'], müssen: ['eigentlich mehr schlafen', 'really ought to sleep more'], werden: ['gern länger bleiben', 'would like to stay longer'] }),
  };
  function praes(r, list, ps = ['ich', 'du', 'er', 'wir', 'ihr', 'sie']) {
    const v = r.pick(list), [p, w] = who(r, ps), s = stem(v), right = form(v, p === 'sie' ? 'wir' : p);
    return `? ${cap(w)} ${gap(r, right, [v.du, v.er, form(v, 'ihr'), s + 'e', v.inf, s + 'st'], v.inf)} ${v.rest}. = ${v.inf}: ${v.en}`;
  }
  function mod(r, set, frames, front = '') {
    const inf = r.pick(Object.keys(set)), [i, w] = r.pick([[0, 'ich'], [0, 'er'], [0, 'Anna'], [1, 'du'], [2, 'wir'], [2, 'die Kinder'], [3, 'ihr']]), f = set[inf].split(' ');
    const real = Object.values(WORDS.modal.now).flatMap(x => x.split(' '));
    const other = Object.values(WORDS.modal).filter(o => o !== set && o[inf]).map(o => o[inf].split(' ')[i]).filter(x => set === WORDS.modal.now || real.includes(x) && x !== f[i] || front);
    const g = gap(r, f[i], [...f, ...(front ? other : [])], inf), [rest, en] = frames[inf];
    return front ? `? ${front}${g} ${w} ${rest}. = ${inf} (past): ${en}` : `? ${cap(w)} ${g} ${rest}. = ${inf}: ${en}`;
  }

  // endings of adjectives: [masculine, feminine, neuter, plural]
  const END = { def: { nom: ['e', 'e', 'e', 'en'], akk: ['en', 'e', 'e', 'en'], dat: ['en', 'en', 'en', 'en'] }, ein: { nom: ['er', 'e', 'es', 'en'], akk: ['en', 'e', 'es', 'en'], dat: ['en', 'en', 'en', 'en'] }, null: { nom: ['er', 'e', 'es'], akk: ['en', 'e', 'es'], dat: ['em', 'er', 'em'] } };
  const G = { der: 0, die: 1, das: 2 };
  const adj = (r, kind) => {
    const c = r.pick(['nom', 'akk', 'dat']), food = kind === 'null', n = r.pick(food ? nouns('f') : WORDS.nouns.filter(thing)), [ad, en] = r.pick(food ? WORDS.foodAdj : WORDS.adj), pl = !food && r.chance(.25);
    const e = END[kind][c][pl ? 3 : G[n.art]], g = gap(r, ad + e, ['e', 'en', 'er', 'es', 'em'].map(x => ad + x), ad);
    const noun = pl ? c === 'dat' ? datPl(n) : n.pl : n.n;
    const why = ` # ${pl ? 'Plural' : n.art + ' ' + n.n}, ${{ nom: 'nominative', akk: 'accusative', dat: 'dative' }[c]}: -${e}`;
    if (food) return { nom: `? Das ist ${g} ${noun}. = That is ${en} ${n.en}.`, akk: `? Ich kaufe ${g} ${noun}. = I buy ${en} ${n.en}.`, dat: `? Das ist ein Rezept mit ${g} ${noun}. = That's a recipe with ${en} ${n.en}.` }[c] + why;
    const plain = n.en.replace(/^\(.*?\) /, ''), det = pl ? kind === 'def' ? c === 'dat' ? 'den' : 'die' : c === 'dat' ? 'meinen' : 'meine' : (kind === 'def' ? DER : EIN)[c][n.art];
    const eng = pl ? `${kind === 'def' ? 'the' : 'my'} ${en} ${{ man: 'men', woman: 'women', child: 'children', mouse: 'mice', knife: 'knives', shelf: 'shelves', glass: 'glasses', dress: 'dresses', cherry: 'cherries', baby: 'babies' }[plain] || plain + 's'}` : `${kind === 'def' ? 'the' : /^[aeiou]/.test(en) ? 'an' : 'a'} ${en} ${plain}`;
    return { nom: `? Hier ${pl ? 'sind' : 'ist'} ${det} ${g} ${noun}. = Here ${pl ? 'are' : 'is'} ${eng}.`, akk: `? Ich suche ${det} ${g} ${noun}. = I'm looking for ${eng}.`, dat: `? Ich träume von ${det} ${g} ${noun}. = I dream of ${eng}.` }[c] + why;
  };

  const ONE = [['Ich fahre mit _.', 'Bus Zug Auto Straßenbahn Fahrrad', 'dat', "I'm going by %."], ['Das Geschenk ist für _.', 'Vater Mutter Kind Lehrerin Chef Baby', 'akk', 'The present is for the %.'], ['Wir gehen durch _.', 'Park Wald Stadt Garten Dorf Küche', 'akk', "We're walking through the %."], ['Er kommt gerade aus _.', 'Haus Küche Garten Schule Kino Büro Museum', 'dat', "He's just coming out of the %."], ['Das Paket ist von _.', 'Bruder Schwester Lehrer Freundin Tochter', 'dat', 'The parcel is from the %.'], ['Gestern war ich bei _.', 'Arzt Ärztin Chef Freundin', 'dat', "Yesterday I was at the %'s."], ['Nach _ gehen wir nach Hause.', 'Film Konzert Arbeit Kurs Schule Prüfung', 'dat', 'After the % we go home.'], ['Das Café liegt gegenüber _.', 'Bahnhof Schule Park Kirche Museum Hotel', 'dat', 'The café is opposite the %.'], ['Wir laufen um _.', 'See Haus Park Kirche Dorf', 'akk', 'We run around the %.'], ['Ich habe nichts gegen _.', 'Plan Idee Hund Katze Preis Film', 'akk', 'I have nothing against the %.'], ['Er geht ohne _ aus dem Haus.', 'Schlüssel Tasche Handy Mantel Jacke Hund', 'akk', 'He leaves the house without the %.']];
  const TWO = [['Ich lege den Schlüssel auf _.', 'akk', 'I put the key on the %.', 'Tisch Stuhl Bett Regal Sofa Schrank'], ['Der Schlüssel liegt auf _.', 'dat', 'The key is lying on the %.', 'Tisch Stuhl Bett Regal Sofa Schrank'], ['Ich stelle das Fahrrad neben _.', 'akk', 'I put the bike next to the %.', 'Haus Garage Tür Baum Auto Schule'], ['Das Fahrrad steht neben _.', 'dat', 'The bike is standing next to the %.', 'Haus Garage Tür Baum Auto Schule'], ['Ich hänge die Lampe über _.', 'akk', 'I hang the lamp over the %.', 'Tisch Bett Sofa Tür Spiegel'], ['Die Lampe hängt über _.', 'dat', 'The lamp is hanging over the %.', 'Tisch Bett Sofa Tür Spiegel'], ['Er stellt die Tasche unter _.', 'akk', 'He puts the bag under the %.', 'Tisch Stuhl Bett Sofa'], ['Die Tasche steht unter _.', 'dat', 'The bag is under the %.', 'Tisch Stuhl Bett Lampe'], ['Wir warten hinter _.', 'dat', 'We are waiting behind the %.', 'Kirche Bahnhof Kino Schule Hotel'], ['Stell den Stuhl vor _!', 'akk', 'Put the chair in front of the %!', 'Fenster Tür Schrank Spiegel Regal']];
  const VP = `Wir warten {auf|für|an|über} besseres Wetter. = We're waiting for better weather.
Denkst du noch {an|auf|von|für} unseren Urlaub? = Do you still think of our holiday?
Ich träume {von|auf|an|über} einer langen Reise. = I dream of a long journey.
Er interessiert sich {für|in|an|um} Kunst. = He's interested in art.
Kannst du dich {an|auf|über|von} mich erinnern? = Can you remember me?
Sie kümmert sich {um|für|an|auf} den Garten. = She looks after the garden.
Hast du Angst {vor|von|auf|über} dem Hund? = Are you afraid of the dog?
Wir nehmen {an|in|bei|auf} einem Kurs teil. = We're taking part in a course.
Achten Sie bitte {auf|an|für|um} die Stufe! = Please mind the step!
Er bittet mich {um|für|nach|auf} Hilfe. = He asks me for help.
Fragst du ihn {nach|um|für|über} dem Weg? = Will you ask him the way?
Ich glaube {an|in|auf|für} dich. = I believe in you.
Wir laden euch {zu|für|an|nach} unserem Fest ein. = We're inviting you to our party.
Sie telefoniert {mit|zu|an|bei} ihrer Mutter. = She's on the phone with her mother.
Gewöhnst du dich {an|zu|auf|mit} die Kälte? = Are you getting used to the cold?
Das hängt {von|auf|an|mit} dem Wetter ab. = That depends on the weather.
Er beschwert sich {über|für|an|von} das Essen. = He complains about the food.
Ich entschuldige mich {für|über|an|von} den Fehler. = I apologise for the mistake.
Das Essen riecht {nach|wie nach|an|auf} Knoblauch. = The food smells of garlic.
Sie bewirbt sich {um|an|über|zu} eine Stelle. = She's applying for a job.
Wir verabschieden uns {von|an|auf|zu} den Gästen. = We say goodbye to the guests.
Er verliebt sich {in|mit|an|auf} die Nachbarin. = He falls in love with the neighbour.
Konzentrier dich {auf|an|zu|für} deine Arbeit! = Concentrate on your work!
Ich verzichte heute {auf|an|von|für} Zucker. = I'm going without sugar today.`.replace('wie nach|', 'zu|').split('\n');
  const prep = {
    one: r => { const [s, list, c, en] = r.pick(ONE), n = by(r.pick(list.split(' '))); return `? ${s.replace('_', gap(r, DER[c][n.art], ALL, n.art) + ' ' + n.n)} = ${en.replace('%', n.en.replace(/^\(.*?\) /, '')).replace('the work', 'work')}${note(n)}`; },
    two: r => { const [s, c, en, list] = r.pick(TWO), n = by(r.pick(list.split(' ').filter(by))); return `? ${s.replace('_', gap(r, DER[c][n.art], ALL, n.art) + ' ' + n.n)} = ${en.replace('%', n.en)} # ${n.art} ${n.n}. ${c === 'akk' ? 'Wohin? Accusative.' : 'Wo? Dative.'}`; },
    verb: r => '? ' + r.pick(VP),
  };
  return {
    gender: r => { const n = r.pick(WORDS.nouns); return `? {${[n.art, ...['der', 'die', 'das'].filter(x => x !== n.art)].join('|')}} ${n.n} = the ${n.en}`; },
    ein: r => { const n = r.pick(nouns('po')); return `? Das ist ${gap(r, EIN.nom[n.art], ['ein', 'eine', 'einen', 'einer'], n.art, .2)} ${n.n}. = That's ${a(n.en)}.${note(n)}`; },
    plural: r => { const n = r.pick(WORDS.nouns.filter(n => n.pl)), b = n.n.replace(/e$/, ''), u = uml(b); return `? ${n.art} ${n.n}, zwei ${gap(r, n.pl, [b + 'e', b + 'er', b + 'en', n.n + 's', u + 'e', u + 'er', n.n].filter(x => !/eee|ee[rn]?$/.test(x) || x === n.n), n.n, .5)} = one ${n.en}, two of them`; },
    case: (r, c) => {
      const n = r.pick(c === 'akk' ? WORDS.nouns.filter(thing) : c === 'dat' ? nouns('p') : nouns('po').filter(n => n.gen)), g = artOf(r, c, n), t = x => isEin(g) ? a(x) : 'the ' + x;
      if (c === 'akk') { const [v, en] = r.pick([['Ich suche', "I'm looking for"], ['Wir sehen', 'We see'], ['Ich brauche', 'I need'], ['Sie malt', 'She paints']]); return `? ${v} ${g} ${n.n}. = ${en} ${t(n.en)}.${note(n)}`; }
      if (c === 'dat') { const [v, en] = r.pick([['Ich helfe', "I'm helping"], ['Wir danken', 'We thank'], ['Er folgt', "He's following"], ['Das Haus gehört', 'The house belongs to']]); return `? ${v} ${g} ${n.n}. = ${en} ${t(n.en)}.${note(n)}`; }
      const [v, en] = r.pick(n.k === 'p' ? [['Der Name', 'The name'], ['Das Haus', 'The house']] : [['Die Farbe', 'The colour'], ['Der Preis', 'The price']]);
      return `? ${v} ${g} ${n.gen} gefällt mir. = I like ${en.toLowerCase()} of the ${n.en}.${note(n)}`;
    },
    adj, prep: (r, k) => prep[k](r), verb: (r, k) => verb[k](r),
    part: (r, k) => {
      const list = [...WORDS.verbs, ...WORDS.split].filter(v => k !== 'haben' || v.aux === 'hat'), v = r.pick(list), w = r.pick(k === 'aux' ? ['er', 'Anna', 'ich', 'wir'] : ['ich', 'er', 'wir', 'Anna']);
      const f = x => ({ ich: { hat: 'habe', ist: 'bin' }, wir: { hat: 'haben', ist: 'sind' } }[w]?.[x] || x), s = v.past ? stem(v) : v.inf;
      if (k === 'aux') return `? ${cap(w)} {${f(v.aux)}|${f(v.aux === 'hat' ? 'ist' : 'hat')}} ${v.rest} ${v.part}. = ${v.inf}: ${v.en}`;
      const wrong = v.past ? ['ge' + s + 't', 'ge' + s + 'en', s + 't', v.inf, v.past] : ['ge' + v.inf, v.inf, 'ge' + v.part.replace('ge', '')];
      return `? ${cap(w)} ${f(v.aux)} ${v.rest} ${gap(r, v.part, wrong, v.inf, .5)}. = ${v.inf}: ${v.en}`;
    },
    comp: r => { const [b, c, s, en] = r.pick(WORDS.comp), plain = /e[lr]$/.test(b) ? '' : b + 'er';
      return r.chance(.6) ? `? Das hier ist ${gap(r, c, ['mehr ' + b, plain, s, 'am ' + c].filter(x => x !== c), b)} als das da. = ${b} (${en}): more than that one` : `? Von allen ist das hier am ${gap(r, s, [c, b + 'sten', s.replace(/n$/, ''), b + 'esten'], b)}. = ${b} (${en}): the most of all`; },
    rel: r => {
      const c = r.pick(['nom', 'akk', 'dat']), pl = r.chance(.3), n = r.pick(nouns('p')), f = pl ? { nom: 'die', akk: 'die', dat: 'denen' }[c] : DER[c][n.art], who = n.en.replace(/^\(.*?\) /, '');
      const [t, en] = { nom: [pl ? 'hier wohnen' : 'hier wohnt', 'who lives here'], akk: ['ich suche', "I'm looking for"], dat: ['ich helfe', "I'm helping"] }[c];
      return `? ${pl ? 'Das sind die ' + n.pl : `Das ist ${n.art} ${n.n}`}, {${[f, ...r.some(['der', 'die', 'das', 'den', 'dem', 'denen'].filter(x => x !== f), 3)].join('|')}} ${t}. = ${pl ? `Those are the ones (${who}, plural)` : `That's the ${who}`} ${pl ? en.replace('lives', 'live') : en}. # ${pl ? 'Plural' : n.art + ' ' + n.n}, ${{ nom: 'nominative', akk: 'accusative', dat: 'dative' }[c]}`;
    },
  };
})();
if (typeof module !== 'undefined') module.exports = { WORDS, DRILLS };
