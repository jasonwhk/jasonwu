/* Lessons, level A2. The format is explained at the top of a1.js. */
LEVEL('a2', 'A2', 'Clay', 'Everyday talk: the dative, the past, reasons and comparisons.');

L('a2-dat', 'dem', 'The dative', 'Der Dativ', `
- The **dative** marks the person who receives something or benefits: _Ich gebe dem Kind ein Eis._ Ask _wem?_ (to whom?).
- _der_ and _das_ become _dem_, _die_ becomes _der_, plural _die_ becomes _den_.
- In the dative plural the noun also adds _-n_, unless it already ends in _-n_ or _-s_: _den Kindern_.
- With two noun objects, the person (dative) comes before the thing (accusative).
| | der | die | das | Plural
| Nominativ | der, ein | die, eine | das, ein | die, keine
| Akkusativ | den, einen | die, eine | das, ein | die, keine
| Dativ | dem, einem | der, einer | dem, einem | den, keinen
e Sie zeigt der Frau den Weg. = She shows the woman the way.
? Ich gebe {dem|den|der|das} Mann das Buch. = I give the man the book.
? Wir schenken {der|die|den|dem} Mutter Blumen. = We give the mother flowers.
? Er kauft {dem|das|den|der} Kind ein Eis. = He buys the child an ice cream.
? Die Lehrerin hilft {den|die|der|dem} Schülern. = The teacher helps the pupils. # Plural dative: den, and the noun takes -n.
? Ich schreibe {einer|eine|einen|einem} Freundin eine E-Mail. = I'm writing an email to a (female) friend.
? Oma erzählt {ihrem|ihren|ihr|ihrer} Enkel eine Geschichte. = Grandma tells her grandson a story. # der Enkel, dative: ihrem.
? {Wem|Wen|Wer|Was} gehört die Tasche? = Who does the bag belong to?
? Zeigst du [dem<der>] Gast das Zimmer? = Will you show the guest the room?
? Ich bringe [der<die>] Nachbarin die Zeitung. = I bring the neighbour (a woman) the newspaper.
? Der Vater liest den [Kindern<Kinder>] ein Buch vor. = The father reads the children a book. # Dative plural adds -n.
> Ich | schenke | meinem Bruder | ein Fahrrad = I'm giving my brother a bicycle. # Person first, then the thing.
> Der Kellner | bringt | den Gästen | die Speisekarte = The waiter brings the guests the menu.
! Ich gebe *die>der* Katze Milch. = I give the cat milk.
! Sie dankt den *Leute>Leuten*. = She thanks the people. # Dative plural adds -n.
@ case:dat
`);

L('a2-pron', 'mir', 'me, you, him', 'Personalpronomen im Akkusativ und Dativ', `
- Pronouns have cases too. _Ich sehe dich_ (accusative), but _Ich helfe dir_ (dative).
- A thing takes the pronoun of its gender: _Der Tisch ist schön. Ich kaufe ihn._
- With two objects: if the thing is a pronoun, it goes first: _Ich gebe es dir._ Otherwise the person goes first: _Ich gebe dir das Buch._
| Nominativ | Akkusativ | Dativ
| ich | mich | mir
| du | dich | dir
| er | ihn | ihm
| sie | sie | ihr
| es | es | ihm
| wir | uns | uns
| ihr | euch | euch
| sie, Sie | sie, Sie | ihnen, Ihnen
e Kannst du mir helfen? = Can you help me?
? Ich liebe {dich|dir|du|dein}. = I love you.
? Kannst du {mir|mich|ich|mein} helfen? = Can you help me? # helfen takes the dative.
? Der Pullover ist schön. Ich nehme {ihn|er|ihm|es}. = The jumper is nice. I'll take it. # der Pullover, so ihn.
? Wo ist meine Brille? Ich finde {sie|es|ihr|ihn} nicht. = Where are my glasses? I can't find them. # die Brille, so sie.
? Heute hat Tom Geburtstag. Ich gratuliere {ihm|ihn|er|ihr}. = It's Tom's birthday today. I congratulate him.
? Anna ist krank. Ich bringe {ihr|sie|ihm|ihnen} eine Suppe. = Anna is ill. I'm taking her a soup.
? Herr Kern, wie geht es {Ihnen|ihnen|Sie|Ihr}? = Mr Kern, how are you?
? Kinder, ich zeige {euch|ihr|ihnen|eure} den Zoo. = Children, I'll show you the zoo.
? Besuchst du [uns<wir>] am Sonntag? = Will you visit us on Sunday?
? Das sind meine Eltern. Ich rufe [sie<they>] oft an. = Those are my parents. I often call them.
? Das Buch gehört [mir<ich>]. = The book belongs to me.
> Ich | gebe | es | dir | morgen = I'll give it to you tomorrow. # Two pronouns: the thing comes first.
> Er | schickt | mir | jeden Tag | eine Nachricht = He sends me a message every day.
! Ich sehe *er>ihn* jeden Tag. = I see him every day.
! Sie gibt *mich>mir* den Schlüssel. = She gives me the key.
& ich=mir; du=dir; er=ihm; wir=uns; ihr=euch; Sie=Ihnen
`);

L('a2-datverb', 'hilft', 'Verbs with the dative', 'Verben mit Dativ', `
- Some verbs have only one object, and it is in the dative. Learn them as a list: _helfen, danken, gefallen, gehören, schmecken, passen, antworten, gratulieren, folgen, glauben, fehlen, wehtun_.
- With _gefallen, schmecken, fehlen, gehören_ the thing is the subject and the person is dative: _Das Bild gefällt mir_ is "the picture pleases me".
- So the verb agrees with the thing: _Die Bilder gefallen mir._
| Dative | Accusative
| Ich helfe dir. | Ich verstehe dich.
| Das gefällt mir. | Ich mag das.
| Ich antworte ihm. | Ich frage ihn.
e Die Suppe schmeckt meinem Vater. = My father likes the soup.
? Ich danke {dir|dich|du|dein} für die Hilfe. = Thank you for the help.
? Der Film gefällt {mir|mich|ich|mein}. = I like the film.
? Die Schuhe {gefallen|gefällt|gefallt|gefälle} mir sehr. = I like the shoes a lot. # The shoes are the subject, and they are plural.
? Die Jacke gehört {meiner|meine|meinen|meinem} Schwester. = The jacket belongs to my sister.
? Ich verstehe {dich|dir|du|deiner} nicht. = I don't understand you. # verstehen is an ordinary accusative verb.
? Das Kleid passt {ihr|sie|ihre|ihren} gut. = The dress fits her well.
? Antworte {dem|den|der|das} Lehrer! = Answer the teacher!
? Fragst du {den|dem|der|des} Lehrer? = Are you going to ask the teacher? # fragen takes the accusative.
? Schmeckt [euch<ihr>] der Kuchen? = Do you all like the cake?
? Mein Kopf tut [mir<ich>] weh. = My head hurts.
? Wir gratulieren [ihm<er>] zum Geburtstag. = We wish him a happy birthday.
? Du fehlst [uns<wir>] sehr. = We miss you a lot. # In German you are the one who is missing.
> Dieses Bild | gefällt | meinem Mann | nicht = My husband doesn't like this picture.
! Kannst du *mich>mir* bitte helfen? = Can you please help me?
! Das Auto gehört *mein>meinem* Chef. = The car belongs to my boss.
`);

L('a2-prep', 'mit', 'Prepositions with one case', 'Präpositionen mit Akkusativ oder Dativ', `
- Always **accusative**: _durch, für, gegen, ohne, um_ (and _bis_).
- Always **dative**: _aus, bei, mit, nach, seit, von, zu, gegenüber, außer, ab_.
- Short forms: _bei dem = beim, von dem = vom, zu dem = zum, zu der = zur_.
- _nach_ for cities and countries without an article, _zu_ for people, shops and events: _nach Rom, zum Arzt_. Say _nach Hause_ (going) and _zu Hause_ (being there).
- _seit_ goes with the present tense: _Ich wohne seit einem Jahr hier._
| Accusative | Dative
| durch den Park | aus dem Haus
| für die Kinder | bei der Arbeit
| gegen den Wind | mit dem Bus
| ohne einen Hut | nach dem Essen
| um den Tisch | seit, von, zu
e Ich fahre mit dem Bus zur Arbeit. = I go to work by bus.
? Ich fahre mit {dem|den|der|das} Zug. = I'm going by train.
? Das Geschenk ist für {den|dem|der|des} Chef. = The present is for the boss.
? Er geht ohne {seinen|seinem|sein|seiner} Hund nicht aus dem Haus. = He doesn't leave the house without his dog.
? Nach {der|die|dem|den} Arbeit gehe ich joggen. = After work I go jogging.
? Ich wohne seit {einem|einen|ein|einer} Jahr in Wien. = I've lived in Vienna for a year.
? Wir laufen durch {den|dem|der|des} Wald. = We run through the forest.
? Am Samstag gehe ich {zum|zur|nach|nach dem} Arzt. = On Saturday I'm going to the doctor.
? Im Sommer fliegen wir {nach|zu|in|zur} Spanien. = In summer we're flying to Spain. # Countries without an article take nach.
? Ich bin müde. Ich gehe {nach|zu|in|zum} Hause. = I'm tired. I'm going home.
? Sie kommt aus [der<die>] Schweiz. = She comes from Switzerland. # aus takes the dative.
? Wohnst du noch bei [deinen<dein>] Eltern? = Do you still live with your parents?
? Die Stühle stehen um [den<der>] Tisch. = The chairs stand around the table.
> Ich | gehe | mit meinen Freunden | ins Kino = I'm going to the cinema with my friends.
! Er kommt mit *die>der* Straßenbahn. = He's coming by tram.
! Ich habe nichts gegen *dem>den* Plan. = I have nothing against the plan.
@ prep:one
`);

L('a2-wechsel', 'ins', 'Where or where to?', 'Wechselpräpositionen', `
- Nine prepositions can take both cases: _in, an, auf, über, unter, vor, hinter, neben, zwischen_.
- _Wohin?_ (movement to a place) takes the **accusative**: _Ich gehe in den Park._
- _Wo?_ (being in a place) takes the **dative**: _Ich bin im Park._
- Verb pairs: _legen, stellen, setzen, hängen_ (put, accusative) and _liegen, stehen, sitzen, hängen_ (be there, dative).
- Moving around inside a place is still _wo_: _Ich laufe im Park._ Short forms: _in dem = im, in das = ins, an dem = am, an das = ans_.
| Wohin? Accusative | Wo? Dative
| Ich gehe ins Kino. | Ich bin im Kino.
| Ich lege es auf den Tisch. | Es liegt auf dem Tisch.
| Er stellt es neben die Tür. | Es steht neben der Tür.
e Das Bild hängt an der Wand. = The picture is hanging on the wall.
? Das Buch liegt auf {dem|den|der|das} Tisch. = The book is on the table.
? Ich lege das Buch auf {den|dem|der|das} Tisch. = I put the book on the table.
? Wir gehen heute {ins|im|in dem|in den} Kino. = We're going to the cinema today.
? Gestern waren wir {im|ins|in den|in das} Theater. = Yesterday we were at the theatre.
? Die Katze sitzt unter {dem|das|den|die} Bett. = The cat is sitting under the bed.
? Häng das Bild bitte an {die|der|dem|den} Wand! = Hang the picture on the wall, please!
? Das Auto steht vor {der|die|den|das} Garage. = The car is in front of the garage.
? Stell das Fahrrad hinter {das|dem|den|der} Haus! = Put the bike behind the house!
? Er {stellt|steht|liegt|sitzt} die Flasche auf den Tisch. = He puts the bottle on the table. # stellen is to put something upright.
? Dein Handy {liegt|legt|stellt|setzt} neben dem Computer. = Your phone is lying next to the computer.
? Ich setze mich neben [meine<mein>] Freundin. = I sit down next to my girlfriend. # Movement: accusative.
? Die Lampe hängt über [dem<der>] Tisch. = The lamp hangs over the table.
? Wir liegen gern [am<an + dem>] Strand. = We like lying on the beach.
> Die Kinder | spielen | gern | im Garten = The children like playing in the garden.
! Ich gehe jetzt in *der>die* Schule. = I'm going to school now.
@ prep:two
`);

L('a2-perf', 'ge-t', 'The past with haben', 'Perfekt mit haben', `
- For the past in everyday speech use _haben_ in second place and a **past participle** at the end: _Ich habe Pizza gegessen._
- Regular verbs: _ge_ + stem + _t_: _machen, gemacht_. Stems in _-t, -d_ add _-et_: _gearbeitet_.
- Irregular verbs mostly: _ge_ + stem + _en_, often with a new vowel: _trinken, getrunken_. Learn them one by one.
- Splitting verbs put _ge_ in the middle: _eingekauft, angerufen_.
- No _ge_ for verbs in _-ieren_ and _be-, er-, ver-, ent-_: _studiert, besucht, verstanden_.
| Verb | Pattern | Participle
| machen | ge…t | gemacht
| sehen | ge…en | gesehen
| einkaufen | …ge…t | eingekauft
| besuchen | …t | besucht
| telefonieren | …iert | telefoniert
e Hast du gut geschlafen? = Did you sleep well?
? Ich habe Fußball {gespielt|gespielen|spielt|gespielet}. = I played football.
? Wir haben einen Film {gesehen|geseht|gesieht|sehen}. = We watched a film.
? Was hast du {gemacht|gemachen|macht|machen}? = What did you do?
? Er hat in Berlin {studiert|gestudiert|studieren|gestudieren}. = He studied in Berlin. # -ieren verbs have no ge-.
? Ich habe meine Oma {besucht|gebesucht|besuchen|besuchtet}. = I visited my grandma. # be- verbs have no ge-.
? Hast du im Supermarkt {eingekauft|geeinkauft|einkauft|eingekaufen}? = Did you go shopping at the supermarket?
? Wir {haben|sind|werden|seid} lange geschlafen. = We slept a long time.
? Ich habe zu viel [gegessen<essen>]. = I've eaten too much.
? Sie hat einen Brief [geschrieben<schreiben>]. = She wrote a letter.
? Er hat gestern lange [gearbeitet<arbeiten>]. = He worked late yesterday.
? Hast du die Frage [verstanden<verstehen>]? = Did you understand the question?
> Ich | habe | gestern | meinen Bruder | angerufen ~ Ich | habe | meinen Bruder | gestern | angerufen = I called my brother yesterday.
> Wo | hast | du | Deutsch | gelernt = Where did you learn German?
! Wir haben Kaffee *getrinkt>getrunken*. = We drank coffee.
& trinken=getrunken; finden=gefunden; nehmen=genommen; sprechen=gesprochen; helfen=geholfen; schreiben=geschrieben
@ part:haben
`);

L('a2-perfsein', 'ist ge-', 'The past with sein', 'Perfekt mit sein', `
- Use _sein_ instead of _haben_ for verbs that move you from one place to another: _gehen, fahren, kommen, fliegen, laufen, reisen_.
- Also for a change of state: _aufstehen, einschlafen, aufwachen, sterben, wachsen, werden_.
- And for _sein, bleiben_ and _passieren_: _Ich bin zu Hause geblieben. Was ist passiert?_
- If the verb has a direct object, it is _haben_: _Ich habe das Auto gefahren._
| sein | haben
| Ich bin nach Rom geflogen. | Ich habe Rom gesehen.
| Er ist eingeschlafen. | Er hat geschlafen.
| Wir sind geblieben. | Wir haben gewartet.
e Sie ist um sechs aufgestanden. = She got up at six.
? Ich {bin|habe|werde|hat} nach Hause gegangen. = I went home.
? Wir {sind|haben|werden|seid} mit dem Zug gefahren. = We went by train.
? Tom {hat|ist|wird|habt} ein Buch gelesen. = Tom read a book.
? {Bist|Hast|Ist|Hat} du gestern zu Hause geblieben? = Did you stay at home yesterday? # bleiben takes sein, although nothing moves.
? Was {ist|hat|bist|sind} passiert? = What happened?
? Das Kind {ist|hat|haben|sind} schnell eingeschlafen. = The child fell asleep quickly. # Falling asleep is a change of state.
? Das Kind {hat|ist|sind|haben} zehn Stunden geschlafen. = The child slept for ten hours. # Sleeping is not a change.
? Meine Tante {ist|hat|sind|haben} letztes Jahr gestorben. = My aunt died last year.
? Er ist nach Amerika [geflogen<fliegen>]. = He flew to America.
? Wann seid ihr [angekommen<ankommen>]? = When did you arrive?
? Sie ist Ärztin [geworden<werden>]. = She became a doctor.
> Wir | sind | am Sonntag | spät | aufgestanden = We got up late on Sunday.
> Ich | bin | noch nie | in Österreich | gewesen = I have never been to Austria.
! Ich *habe>bin* gestern ins Kino gegangen. = I went to the cinema yesterday.
! Sie *ist>hat* viel Wasser getrunken. = She drank a lot of water.
@ part:aux
`);

L('a2-war', 'war', 'was, had, could', 'Präteritum: sein, haben, Modalverben', `
- For _sein, haben_ and the modal verbs, people use the short simple past even when they talk: _Ich war krank. Ich hatte Fieber. Ich konnte nicht kommen._
- Modal verbs lose their umlaut in the past: _können, konnte; müssen, musste; dürfen, durfte_. _mögen_ becomes _mochte_.
- _ich_ and _er/sie/es_ are always the same in this tense.
- _es gab_ is the past of _es gibt_.
| | sein | haben | können | wollen
| ich, er | war | hatte | konnte | wollte
| du | warst | hattest | konntest | wolltest
| wir, sie | waren | hatten | konnten | wollten
| ihr | wart | hattet | konntet | wolltet
e Als Kind wollte ich Pilot werden. = As a child I wanted to be a pilot.
? Gestern {war|bin|hatte|wäre} ich krank. = Yesterday I was ill.
? Wo {warst|wart|war|hast} du gestern? = Where were you yesterday?
? Wir {hatten|haben|waren|hatte} letzte Woche keine Zeit. = We had no time last week.
? Ihr {wart|warst|waren|war} gestern sehr nett zu mir. = You were very nice to me yesterday.
? Ich {konnte|könnte|kannte|konntet} gestern nicht schlafen. = I couldn't sleep yesterday. # No umlaut in the past. könnte means "could" as in "would be able to".
? Er {musste|müsste|muss|musstet} gestern lange arbeiten. = He had to work late yesterday.
? Früher {durfte|darf|dürfte|durftet} man hier rauchen. = You used to be allowed to smoke here.
? Als Kind [wollte<wollen>] er Arzt werden. = As a child he wanted to be a doctor.
? Es [gab<geben>] gestern Fisch zum Mittagessen. = There was fish for lunch yesterday.
? Warum [warst<sein>] du gestern nicht im Kurs? = Why weren't you in class yesterday?
? Meine Eltern [hatten<haben>] früher zwei Katzen. = My parents used to have two cats.
> Ich | konnte | gestern | leider | nicht | kommen ~ Ich | konnte | leider | gestern | nicht | kommen = Unfortunately I couldn't come yesterday.
! Wir *war>waren* im Urlaub in Italien. = We were on holiday in Italy.
! Ich *müsste>musste* gestern zum Zahnarzt gehen. = I had to go to the dentist yesterday.
@ verb:praet-modal
`);

L('a2-weil', 'weil', 'because, that, if', 'Nebensätze: weil, dass, ob, wenn', `
- _weil_ (because), _dass_ (that), _ob_ (whether) and _wenn_ (if, whenever) start a side clause. In a side clause the conjugated verb goes to the **very end**.
- There is always a comma between the two clauses.
- If the side clause comes first, the main clause starts with its verb: _Weil ich krank bin, bleibe ich zu Hause._
- _ob_ is "if" when you could say "whether". _wenn_ is "if" for a condition.
- Splitting verbs join up again: _…, weil ich früh aufstehe._
| Main clause | Side clause
| Ich bleibe zu Hause, | weil ich krank bin.
| Ich glaube, | dass er heute kommt.
| Weißt du, | ob sie Deutsch spricht?
e Wenn es regnet, nehmen wir den Bus. = If it rains, we take the bus.
? Ich lerne Deutsch, {weil|dass|ob|denn} ich in Wien arbeite. = I'm learning German because I work in Vienna. # The verb is at the end, so denn doesn't fit.
? Ich hoffe, {dass|weil|ob|wenn} du bald kommst. = I hope that you'll come soon.
? Ich weiß nicht, {ob|dass|wenn|weil} er heute arbeitet. = I don't know whether he's working today.
? {Wenn|Ob|Dass|Als} du Hunger hast, koche ich etwas. = If you're hungry, I'll cook something.
? Er kommt nicht, weil er {krank ist|ist krank|krank sein|krank bist}. = He's not coming because he's ill.
? Weil es regnet, {bleiben wir|wir bleiben|bleibt wir|wir bleibt} zu Hause. = Because it's raining, we're staying at home. # The side clause fills place one, so the verb comes next.
? Sie sagt, dass sie morgen {ankommt|kommt an|an kommt|ankommen}. = She says that she's arriving tomorrow.
> Ich gehe ins Bett, | weil | ich | sehr | müde | bin = I'm going to bed because I'm very tired.
> Ich glaube, | dass | das Museum | heute | geschlossen | ist ~ Ich glaube, | dass | heute | das Museum | geschlossen | ist = I think that the museum is closed today.
> Können Sie mir sagen, | ob | der Zug | schon | abgefahren | ist = Can you tell me whether the train has already left?
> Wenn ich Zeit habe, | besuche | ich | dich | am Sonntag = If I have time, I'll visit you on Sunday.
> Er sagt, | dass | er | nicht | kommen | kann = He says that he can't come. # The modal verb comes last.
? Ich freue mich, [dass<that>] du hier bist. = I'm glad that you're here.
! Ich frage ihn, *wenn>ob* er mitkommt. = I'll ask him if he's coming along. # You could say "whether", so ob.
`);

L('a2-als', 'als', 'when, when, when', 'als, wenn, wann', `
- _als_: one single event or one period in the past. _Als ich klein war, …_
- _wenn_: the present or the future, or something that happened again and again. _Immer wenn sie kam, …_
- _wann_: only for questions, direct or indirect. _Ich weiß nicht, wann er kommt._
- After all three, in a side clause, the verb goes to the end.
| Time | Word
| once in the past | als
| every time, any tense | wenn
| now or in the future | wenn
| a question about the time | wann
e Als ich nach Hause kam, war niemand da. = When I came home, nobody was there.
? {Als|Wenn|Wann|Ob} ich sechs Jahre alt war, kam ich in die Schule. = When I was six, I started school. # One period in the past.
? {Wenn|Als|Wann|Ob} ich nach Hause komme, rufe ich dich an. = When I get home I'll call you.
? {Wann|Wenn|Als|Ob} kommst du nach Hause? = When are you coming home?
? Immer {wenn|als|wann|ob} wir Oma besuchten, gab es Kuchen. = Whenever we visited grandma, there was cake. # It happened again and again.
? Weißt du, {wann|wenn|als|dass} der Film beginnt? = Do you know when the film starts?
? {Als|Wenn|Wann|Dass} ich gestern aufwachte, schien die Sonne. = When I woke up yesterday, the sun was shining.
? Ich war glücklich, {als|wenn|wann|ob} ich gestern den Brief bekam. = I was happy when I got the letter yesterday.
? Jedes Mal, {wenn|als|wann|ob} es schneite, blieben wir zu Hause. = Every time it snowed, we stayed at home.
? [Als<when>] mein Bruder geboren wurde, war ich vier. = When my brother was born, I was four.
? Sag mir bitte, [wann<when>] du Zeit hast! = Tell me when you have time, please!
> Als ich jung war, | hatte | ich | lange | Haare = When I was young, I had long hair.
> Wenn das Wetter schön ist, | gehen | wir | in den Park = When the weather is nice, we go to the park.
! *Wenn>Als* ich gestern ankam, regnete es. = When I arrived yesterday, it was raining.
! Ich weiß nicht, *wenn>wann* der Bus kommt. = I don't know when the bus is coming.
`);

L('a2-reflex', 'sich', 'Verbs with sich', 'Reflexive Verben', `
- Some verbs need a pronoun that points back to the subject: _sich freuen, ich freue mich_.
- Only _er/sie/es_ and _sie/Sie_ have a special word, _sich_. The others use the normal pronouns.
- If there is already a direct object, the reflexive pronoun becomes dative: _Ich wasche mich_, but _Ich wasche mir die Hände_.
- Everyday ones: _sich waschen, sich anziehen, sich beeilen, sich treffen, sich setzen, sich fühlen, sich erinnern, sich interessieren_.
| | Akkusativ | Dativ
| ich | mich | mir
| du | dich | dir
| er, sie, es | sich | sich
| wir | uns | uns
| ihr | euch | euch
| sie, Sie | sich | sich
e Wir treffen uns um acht. = We're meeting at eight.
? Ich freue {mich|mir|sich|ich} auf das Wochenende. = I'm looking forward to the weekend.
? Er wäscht {sich|sein|er|uns} jeden Morgen kalt. = He washes in cold water every morning.
? Beeilt {euch|sich|dich|ihr}, Kinder! = Hurry up, children!
? Wir treffen {uns|sich|wir|mir} vor dem Kino. = We're meeting in front of the cinema.
? Interessierst du {dich|dir|sich|du} für Musik? = Are you interested in music?
? Ich putze {mir|mich|sich|meine} die Zähne. = I'm brushing my teeth. # die Zähne is the direct object, so the pronoun is dative.
? Du musst {dir|dich|sich|deine} die Hände waschen. = You have to wash your hands.
? Setzen Sie {sich|Sie|Ihnen|euch} bitte! = Please sit down!
? Ich fühle [mich<ich>] heute nicht gut. = I don't feel well today.
? Erinnerst du [dich<du>] an unseren Urlaub? = Do you remember our holiday?
? Meine Eltern haben [sich<sie>] in Paris kennengelernt. = My parents met in Paris.
> Er | hat | sich | über das Geschenk | gefreut = He was pleased about the present.
> Ich | muss | mich | noch | schnell | anziehen = I just have to get dressed quickly.
! Sie ärgert *ihr>sich* über den Lärm. = She's annoyed about the noise.
! Ich kaufe *mich>mir* ein neues Handy. = I'm buying myself a new phone.
`);

L('a2-komp', '-er', 'bigger, biggest', 'Komparativ und Superlativ', `
- Add _-er_ to compare: _klein, kleiner_. German doesn't use "more" for this: _interessanter_.
- "The most": _am …-sten_, or _der, die, das …-ste_ before a noun. After _t, d, s, ß, z_ mostly add an _e_: _am ältesten_.
- Many short words take an umlaut: _alt, älter; groß, größer; jung, jünger; warm, wärmer; kurz, kürzer_.
- "Than" is _als_. "As … as" is _so … wie_.
- Learn: _gut, besser, am besten; viel, mehr, am meisten; gern, lieber, am liebsten; hoch, höher, am höchsten; nah, näher, am nächsten_.
| | -er | am -sten
| schnell | schneller | am schnellsten
| alt | älter | am ältesten
| gut | besser | am besten
| viel | mehr | am meisten
| gern | lieber | am liebsten
e Mein Bruder ist größer als ich. = My brother is taller than me.
? Der Zug ist {schneller|mehr schnell|schnell|schnellerer} als der Bus. = The train is faster than the bus.
? Anna ist älter {als|wie|dass|so} ich. = Anna is older than me.
? Ich bin so groß {wie|als|so|dass} mein Vater. = I'm as tall as my father.
? Deutsch ist {interessanter|mehr interessant|interessantest|am interessant} als Mathe. = German is more interesting than maths.
? Ich trinke {lieber|gerner|besser gern|mehr gern} Tee als Kaffee. = I prefer tea to coffee.
? Dieser Berg ist {höher|hocher|höcher|hoher} als der andere. = This mountain is higher than the other one.
? Von allen Kindern läuft Tim {am schnellsten|am schnellste|schnellsten|der schnellst}. = Of all the children Tim runs the fastest.
? Heute ist es [wärmer<warm>] als gestern. = It's warmer today than yesterday.
? Dein Kuchen schmeckt [besser<gut>] als meiner. = Your cake tastes better than mine.
? Berlin hat [mehr<viel>] Einwohner als Köln. = Berlin has more inhabitants than Cologne.
? Hier ist es im Januar am [kältesten<kalt>]. = It's coldest here in January.
> Mein Handy | ist | genauso | teuer | wie | deins = My phone is just as expensive as yours.
! Meine Schwester ist jünger *wie>als* ich. = My sister is younger than me.
! Im Sommer sind die Tage *langer>länger*. = In summer the days are longer.
& gut=besser; viel=mehr; gern=lieber; hoch=höher; nah=näher; groß=größer
@ comp
`);

L('a2-adj1', '-e -en', 'Adjectives after der', 'Adjektivdeklination nach dem bestimmten Artikel', `
- After _sein_ an adjective has no ending: _Das Auto ist neu._ Before a noun it always has one: _das neue Auto_.
- After _der, die, das, dieser, jeder, welcher_ the article already shows the case, so the adjective only takes _-e_ or _-en_.
- _-e_ in five places: _der, die, das_ in the nominative and _die, das_ in the accusative. Everywhere else it is _-en_.
| | der | die | das | Plural
| Nominativ | der alte | die alte | das alte | die alten
| Akkusativ | den alten | die alte | das alte | die alten
| Dativ | dem alten | der alten | dem alten | den alten
e Der kleine Hund schläft unter dem alten Tisch. = The little dog is sleeping under the old table.
? Der {neue|neuer|neuen|neu} Lehrer ist nett. = The new teacher is nice.
? Ich kaufe den {roten|rote|roter|rot} Pullover. = I'm buying the red jumper.
? Das {kleine|kleines|kleinen|klein} Kind weint. = The small child is crying.
? Die {alten|alte|alter|alt} Häuser sind schön. = The old houses are beautiful. # Plural is always -en after die.
? Wir wohnen in dem {großen|große|großem|großes} Haus dort. = We live in that big house there. # Dative is always -en.
? Nimmst du die {grüne|grünen|grüner|grün} Jacke oder die blaue? = Are you taking the green jacket or the blue one?
? Dieser {junge|junger|jungen|jung} Mann heißt Ali. = This young man is called Ali. # dieser works like der.
? Die Suppe ist {heiß|heiße|heißen|heißes}. = The soup is hot. # After sein there is no ending.
? Ich helfe der [alten<alt>] Frau. = I help the old woman.
? Kennst du das [neue<neu>] Restaurant? = Do you know the new restaurant?
? Er spricht mit den [kleinen<klein>] Kindern. = He's talking to the little children.
> Der | schwarze | Hund | gehört | dem | alten | Mann = The black dog belongs to the old man.
! Ich nehme den *kleine>kleinen* Koffer. = I'll take the small suitcase.
! Welche Farbe hat das *neues>neue* Auto? = What colour is the new car?
@ adj:def
`);

L('a2-adj2', '-er -es', 'Adjectives after ein', 'Adjektivdeklination nach dem unbestimmten Artikel', `
- _ein_ doesn't show whether a noun is masculine or neuter, so the adjective does it: _ein alter Mann_ (der), _ein altes Haus_ (das).
- This happens in only three places: _-er_ for masculine nominative, _-es_ for neuter nominative and accusative. Feminine nominative and accusative take _-e_. Everything else is _-en_.
- _kein_ and _mein, dein, sein_ work the same way. In the plural after them it is _-en_: _meine alten Freunde_.
| | der | die | das | Plural (keine)
| Nominativ | ein alter | eine alte | ein altes | keine alten
| Akkusativ | einen alten | eine alte | ein altes | keine alten
| Dativ | einem alten | einer alten | einem alten | keinen alten
e Das ist ein gutes Buch. = That's a good book.
? Das ist ein {schönes|schöne|schöner|schönen} Bild. = That's a beautiful picture. # das Bild: -es.
? Er ist ein {guter|gute|gutes|guten} Freund. = He's a good friend. # der Freund: -er.
? Ich habe eine {neue|neuen|neuer|neues} Wohnung. = I have a new flat.
? Wir haben einen {kleinen|kleiner|kleine|kleines} Hund. = We have a small dog.
? Sie wohnt in einer {großen|große|großer|großem} Stadt. = She lives in a big city. # Dative is always -en.
? Meine {neuen|neue|neuer|neues} Schuhe tun weh. = My new shoes hurt. # Plural after mein: -en.
? Mein {alter|alte|altes|alten} Computer ist kaputt. = My old computer is broken.
? Ich möchte ein {kaltes|kalter|kalte|kalten} Bier. = I'd like a cold beer.
? Hast du einen [roten<rot>] Stift? = Do you have a red pen?
? Das ist eine [gute<gut>] Idee! = That's a good idea!
? Er fährt mit seinem [neuen<neu>] Fahrrad. = He's riding his new bike.
? Ein [kleines<klein>] Kind spielt im Garten. = A small child is playing in the garden.
> Ich | suche | ein | ruhiges | Zimmer = I'm looking for a quiet room.
! Das ist ein *großer>großes* Problem. = That's a big problem. # das Problem.
! Sie trägt einen *langer>langen* Mantel. = She's wearing a long coat.
@ adj:ein
`);

L('a2-konj', 'aber', 'and, but, so', 'Konjunktionen und Konjunktionaladverbien', `
- _und, aber, oder, denn, sondern_ change nothing. They stand between two sentences and don't count as a place: _Ich bin müde, aber ich komme._
- _deshalb, trotzdem, dann, danach, außerdem, sonst_ do count as the first part, so the verb follows at once: _Ich bin müde. Trotzdem komme ich._
- _sondern_ is "but" after a _nicht_ or _kein_, when you correct something: _nicht rot, sondern blau_.
- _denn_ is "because" with normal word order. _weil_ sends the verb to the end.
| Verb stays second | Verb directly after it
| und, aber, oder | deshalb (that's why)
| denn (because) | trotzdem (all the same)
| sondern (but instead) | sonst (or else)
e Es regnet, deshalb nehme ich den Bus. = It's raining, so I'm taking the bus.
? Ich bin krank, {deshalb|weil|denn|trotzdem} bleibe ich zu Hause. = I'm ill, so I'm staying at home.
? Er ist müde, {aber|deshalb|sondern|trotzdem} er arbeitet weiter. = He's tired, but he keeps working. # The subject comes next, so it must be aber.
? Ich trinke keinen Kaffee, {sondern|aber|denn|oder} Tee. = I don't drink coffee, but tea instead.
? Es regnet. {Trotzdem|Deshalb|Denn|Aber} gehen wir spazieren. = It's raining. We're going for a walk all the same.
? Ich gehe schlafen, {denn|weil|deshalb|ob} ich bin müde. = I'm going to sleep because I'm tired. # The verb is in second place, so denn.
? Beeil dich, {sonst|deshalb|trotzdem|denn} verpassen wir den Zug! = Hurry up, or else we'll miss the train!
? Möchtest du Tee {oder|aber|sondern|denn} Kaffee? = Would you like tea or coffee?
? Zuerst essen wir, {dann|denn|weil|und} gehen wir ins Kino. = First we eat, then we go to the cinema. # The verb follows at once: dann.
> Ich habe kein Geld, | deshalb | kaufe | ich | nichts = I have no money, so I'm not buying anything.
> Das Hotel war teuer, | trotzdem | hat | es | uns | nicht | gefallen = The hotel was expensive, and yet we didn't like it.
> Er kommt nicht, | denn | er | muss | heute | arbeiten = He's not coming because he has to work today.
! Es ist kalt, *trotzdem>deshalb* ziehe ich eine Jacke an. = It's cold, so I'm putting on a jacket.
! Das ist nicht mein Bruder, *aber>sondern* mein Cousin. = That's not my brother but my cousin.
& deshalb=that's why; trotzdem=all the same; sonst=or else; außerdem=besides; danach=after that
`);
