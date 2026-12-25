/* Lessons, level A1. Format of a lesson: L(id, sign, title, German title, text). In the text each line starts with
   -  a rule (**bold**, _German_)        |  a table row (the first one is the header)
   e  an example: German = English
   ?  gaps: {right|wrong|wrong} is a choice, [answer/other answer<hint>] is typed; then " = English # why"
   >  build a sentence: chunks split by |, the first chunk is given, " ~ " starts another accepted order
   !  find the mistake: *wrong>right* (nothing after > means the word has to go)
   &  pairs to match: a=b; c=d
   @  a drill made from words.js (see DRILLS there)
   Keep the ids: saved progress uses them. */
LEVEL('a1', 'A1', 'Topsoil', 'The basics: small sentences about you, your things and your day.');

L('a1-sein', 'bin', 'I am, you are', 'Personalpronomen und sein', `
- German has three words for "you": _du_ for one friend, _ihr_ for several friends, _Sie_ (capital S) for anyone you are polite with.
- _sein_ (to be) is irregular, so learn it whole.
- _sie_ with a small s means "she" with _ist_ and "they" with _sind_. The verb tells you which.
| ich bin | wir sind
| du bist | ihr seid
| er, sie, es ist | sie, Sie sind
e Ich bin müde. = I am tired.
e Seid ihr aus Berlin? = Are you all from Berlin?
? Ich {bin|bist|ist|sind} neu hier. = I'm new here.
? Du {bist|bin|ist|seid} sehr nett. = You are very nice.
? Anna {ist|bist|sind|seid} meine Schwester. = Anna is my sister. # One person, so it's the er/sie/es form.
? Wir {sind|seid|ist|bin} zu Hause. = We are at home.
? Ihr {seid|sind|bist|ist} zu spät! = You (all) are too late! # ihr always takes seid.
? Herr Klein, {sind|seid|bist|ist} Sie Lehrer? = Mr Klein, are you a teacher? # Polite Sie uses the same form as "they".
? Paul und Mia {sind|ist|seid|bin} in Köln. = Paul and Mia are in Cologne.
? Das Buch {ist|sind|bist|seid} interessant. = The book is interesting.
? Wo [bist<sein>] du? = Where are you?
? Ich [bin<sein>] nicht krank. = I am not ill.
? Woher [seid<sein>] ihr? = Where are you all from?
? Die Kinder [sind<sein>] im Garten. = The children are in the garden.
? Lisa ist müde. {Sie|Er|Es|Wir} ist im Bett. = Lisa is tired. She is in bed.
> Ich | bin | heute | nicht | müde = I'm not tired today.
! Ihr *sind>seid* sehr freundlich. = You are very friendly.
! Mein Bruder *bist>ist* Arzt. = My brother is a doctor.
& ich=bin; du=bist; er=ist; ihr=seid; wir=sind
`);

L('a1-praes', '-st', 'Verb endings', 'Präsens: regelmäßige Verben', `
- Take the _-en_ off the verb to get the stem, then add an ending for each person: _wohnen_, _wohn-_, _ich wohne_.
- If the stem ends in _-t_ or _-d_, put an extra _e_ before _-st_ and _-t_: _du arbeitest, er findet_.
- If the stem ends in _-s, -ß_ or _-z_, _du_ only adds _-t_: _du heißt, du tanzt_.
- German has one present tense. _Ich lerne_ means both "I learn" and "I am learning".
| ich wohne | wir wohnen
| du wohnst | ihr wohnt
| er, sie, es wohnt | sie, Sie wohnen
e Wir lernen Deutsch. = We are learning German.
e Arbeitest du heute? = Are you working today?
? Ich {lerne|lernst|lernt|lernen} Deutsch. = I'm learning German.
? Du {wohnst|wohne|wohnt|wohnen} in Hamburg. = You live in Hamburg.
? Mein Vater {kocht|kochst|kochen|koche} gern. = My father likes cooking.
? Ihr {spielt|spielst|spielen|spiele} gut. = You all play well.
? Meine Eltern {kaufen|kauft|kaufst|kaufe} ein Haus. = My parents are buying a house.
? Er {arbeitet|arbeitt|arbeitest|arbeiten} bei der Post. = He works at the post office. # arbeit- ends in t, so an e goes before the ending.
? Wie {heißt|heißst|heißen|heiße} du? = What's your name? # After ß, du only adds -t.
? Was [machst<machen>] du heute? = What are you doing today?
? Sie [trinkt<trinken>] Tee, er auch. = She drinks tea, he does too.
? Wir [kommen<kommen>] aus Spanien. = We come from Spain.
? Du [tanzt<tanzen>] sehr gut. = You dance very well. # tanz- ends in z, so du only adds -t.
? [Findest<finden>] du das gut? = Do you think that's good? # find- ends in d, so it needs an extra e.
> Wir | lernen | heute | Deutsch = We're learning German today.
! Ihr *hören>hört* Musik. = You are listening to music.
! Du *arbeitst>arbeitest* zu viel. = You work too much.
@ verb:praes-reg
`);

L('a1-gender', 'der', 'der, die, das', 'Das Genus', `
- Every noun is masculine (_der_), feminine (_die_) or neuter (_das_). Learn the article with the noun, as if it were one word.
- Usually _der_: male people, days, months, seasons, weather, words in _-ling, -ismus, -or_.
- Always _die_: words in _-ung, -heit, -keit, -schaft, -tion, -tät_. Most words in _-e_ are _die_ too.
- Always _das_: small things in _-chen_ and _-lein_, verbs used as nouns (_das Essen_). Usually _das_: words in _-ment, -um_.
- A compound takes the gender of its last part: _die Hand + der Schuh = der Handschuh_.
| der | die | das
| der Mann | die Frau | das Kind
| der Montag | die Zeitung | das Mädchen
| der Regen | die Lampe | das Zentrum
e Das Mädchen und der Hund sind im Park. = The girl and the dog are in the park.
? {die|der|das} Wohnung = the flat # Words in -ung are always die.
? {das|die|der} Mädchen = the girl # Words in -chen are always das, even for a girl.
? {der|die|das} Sommer = the summer # Seasons are der.
? {die|das|der} Universität = the university # Words in -tät are always die.
? {der|das|die} Freitag = Friday # Days of the week are der.
? {das|der|die} Essen = the food # A verb used as a noun is das.
? {die|der|das} Freiheit = freedom # Words in -heit are always die.
? {das|der|die} Museum = the museum # Words in -um are nearly always das.
? {der|die|das} Schnee = the snow # Weather words are usually der.
? {die|das|der} Bäckerei = the bakery # Words in -erei are die.
? {der|die|das} Haustürschlüssel = the front door key # The last part decides: der Schlüssel.
? {das|die|der} Wörterbuch = the dictionary # The last part decides: das Buch.
? {die|der|das} Information = the information # Words in -tion are always die.
! *Die>Das* Brötchen ist frisch. = The bread roll is fresh. # -chen is always das.
@ gender
`);

L('a1-haben', 'ein', 'to have, a and an', 'haben und der unbestimmte Artikel', `
- "A" is _ein_ for masculine and neuter nouns and _eine_ for feminine nouns. There is no plural "a".
- _haben_ (to have) loses its _b_ with _du_ and _er/sie/es_: _ich habe, du hast, er hat, wir haben, ihr habt, sie haben_.
- Use no article for jobs and nationalities: _Ich bin Lehrer._
- German says _Hunger haben, Durst haben, Zeit haben, Angst haben_ and gives your age with _sein_.
| der | die | das | Plural
| ein Hund | eine Katze | ein Auto | Autos
e Ich habe Hunger. = I'm hungry.
e Das ist eine Katze. = That's a cat.
? Das ist {eine|ein|einen|einer} Lampe. = That is a lamp. # die Lampe, so eine.
? Das ist {ein|eine|einen|einer} Haus. = That is a house. # das Haus, so ein.
? Ist das {ein|eine|einer|eines} Hund? = Is that a dog? # der Hund, so ein.
? Ich {habe|hat|hast|haben} eine Frage. = I have a question.
? Du {hast|habst|hat|habt} Glück. = You're lucky.
? Tom {hat|habt|hast|haben} Durst. = Tom is thirsty.
? Ihr {habt|hat|haben|hast} ein Auto. = You have a car.
? {Hast|Bist|Hat|Ist} du Hunger? = Are you hungry? # In German you have hunger.
? Meine Oma {ist|hat|sind|haben} 80 Jahre alt. = My grandma is 80 years old. # Age uses sein, as in English.
? Wir [haben<haben>] keine Zeit. = We have no time.
? Anna [hat<haben>] eine Katze. Sie heißt Mimi. = Anna has a cat. It's called Mimi.
? Mein Vater ist {Koch|ein Koch|eine Koch|einen Koch}. = My father is a cook. # Jobs have no article.
> Das | ist | eine | gute | Idee = That's a good idea.
! Das ist *ein>eine* Tasche. = That is a bag. # die Tasche.
! Er *habt>hat* zwei Kinder. = He has two children.
@ ein
`);

L('a1-nicht', 'kein', 'not and no', 'nicht und kein', `
- _kein_ means "no" or "not a". Use it where the positive sentence has _ein_ or no article at all: _Ich habe kein Auto. Ich trinke keinen Kaffee._
- _kein_ takes the same endings as _ein_, and in the plural it is _keine_.
- Use _nicht_ for everything else: verbs, adjectives, names and nouns with _der, die, das_ or _mein_.
- _nicht_ stands before the part it denies (an adjective, a place), or at the end if it denies the whole sentence.
| der | die | das | Plural
| kein Hund | keine Katze | kein Auto | keine Autos
e Das ist kein Problem. = That's no problem.
e Ich verstehe das nicht. = I don't understand that.
? Das ist {kein|nicht|keine|keinen} Problem. = That's not a problem.
? Ich bin {nicht|kein|keine|nichts} müde. = I'm not tired. # An adjective takes nicht.
? Wir haben {keine|nicht|kein|keinen} Kinder. = We have no children. # Plural: keine.
? Er kommt {nicht|kein|keine|nein} aus Wien. = He doesn't come from Vienna.
? Das ist {nicht|kein|keine|nichts} mein Auto. = That's not my car. # Before mein, use nicht.
? Ich habe {keine|nicht|kein|nichts} Zeit. = I have no time. # die Zeit, no article: keine.
? Sie trinkt {kein|nicht|keine|nichts} Bier. = She doesn't drink beer. # das Bier, no article: kein.
? Ich mag den Film {nicht|kein|keinen|nein}. = I don't like the film. # Definite article, so nicht.
? Das ist [keine<no>] gute Idee. = That's not a good idea. # die Idee.
? Heute ist [nicht<not>] Montag. = Today isn't Monday.
> Ich | wohne | nicht | in Berlin = I don't live in Berlin. # nicht goes before the place.
> Das Essen | ist | nicht | teuer = The food isn't expensive.
> Ich | verstehe | die Frage | nicht = I don't understand the question.
! Ich habe *nicht>keinen* Hunger. = I'm not hungry. # der Hunger, no article: keinen.
! Das Zimmer ist *kein>nicht* groß. = The room isn't big.
`);

L('a1-plural', '-e -er', 'Plurals', 'Der Plural', `
- In the plural every noun has the same article: _die_.
- There are five main endings, and some words also change _a, o, u_ to _ä, ö, ü_.
- Nearly all feminine nouns take _-(e)n_: _die Lampe, die Lampen_. Words in _-in_ take _-nen_.
- Many masculine nouns take _-e_, often with an umlaut: _der Stuhl, die Stühle_.
- Many short neuter nouns take _-er_, with an umlaut where they can: _das Buch, die Bücher_.
- Words in _-er, -el, -en, -chen_ mostly stay the same. Words that end in a full vowel mostly take _-s_: _das Auto, die Autos_.
| Ending | Singular | Plural
| -(e)n | die Blume | die Blumen
| -e | der Tag | die Tage
| -er | das Kind | die Kinder
| (none) | der Lehrer | die Lehrer
| -s | das Foto | die Fotos
e Die Bücher sind neu. = The books are new.
? eine Frau, zwei {Frauen|Fraus|Fraue|Frauer} = one woman, two women
? ein Kind, drei {Kinder|Kinde|Kinds|Kinden} = one child, three children
? ein Auto, zwei {Autos|Autoe|Autoen|Auter} = one car, two cars
? ein Tisch, vier {Tische|Tischer|Tischen|Tischs} = one table, four tables
? ein Lehrer, zwei {Lehrer|Lehrers|Lehrern|Lehrere} = one teacher, two teachers
? eine Lehrerin, zwei {Lehrerinnen|Lehrerinen|Lehrerins|Lehrerine} = one (female) teacher, two teachers # -in becomes -innen.
? ein Apfel, viele {Äpfel|Apfeln|Äpfeln|Apfels} = one apple, many apples
? ein Mann, zwei [Männer<Mann>] = one man, two men
? ein Haus, viele [Häuser<Haus>] = one house, many houses
? eine Stadt, drei [Städte<Stadt>] = one town, three towns # A few short feminine words take an umlaut and -e.
? eine Zeitung, zwei [Zeitungen<Zeitung>] = one newspaper, two newspapers
? {Die|Der|Das|Den} Fenster sind offen. = The windows are open. # Plural is always die. The verb sind shows that it is plural.
! Meine zwei *Bruder>Brüder* wohnen hier. = My two brothers live here.
& das Buch=die Bücher; der Baum=die Bäume; die Hand=die Hände; der Hund=die Hunde; das Ei=die Eier
@ plural
`);

L('a1-v2', '2.', 'Verb in second place', 'Wortstellung im Hauptsatz', `
- In a normal statement the verb is always the second **part** of the sentence. A part can be several words long.
- Something other than the subject can come first: a time, a place, even the object. The subject then moves to just after the verb.
- The usual order after the verb is time before place: _Ich fahre morgen nach Köln._
- _gern_ after a verb means you like doing it: _Ich lese gern._
| 1 | 2: verb | 3 | Rest
| Ich | gehe | heute | ins Kino.
| Heute | gehe | ich | ins Kino.
| Am Montag | arbeitet | Tom | nicht.
e Morgen kommt meine Mutter. = My mother is coming tomorrow.
> Heute | gehe | ich | ins Kino = Today I'm going to the cinema.
> Morgen | kommt | mein Bruder | nach Hause = My brother is coming home tomorrow.
> Am Abend | lese | ich | gern | ein Buch = In the evening I like to read a book.
> In Berlin | wohnen | viele | Studenten = Many students live in Berlin.
> Ich | fahre | morgen | nach Köln = I'm going to Cologne tomorrow. # Time comes before place.
> Am Wochenende | spielen | wir | im Park | Fußball ~ Am Wochenende | spielen | wir | Fußball | im Park = At the weekend we play football in the park.
> Jetzt | habe | ich | keine Zeit = I have no time now.
> Meine kleine Schwester | trinkt | gern | Milch = My little sister likes drinking milk.
? Heute {arbeite ich|ich arbeite|ich arbeiten|arbeiten ich} nicht. = Today I'm not working.
? Um acht Uhr {beginnt der Film|der Film beginnt|beginnen der Film|der Film beginnen}. = The film starts at eight.
? Mein Bruder {spielt gern|gern spielt|spielt gut gern|gern spielen} Gitarre. = My brother likes playing the guitar.
? Im Sommer {ist es|es ist|sind es|es sind} hier sehr warm. = In summer it's very warm here.
? Am Montag [kommt<kommen>] Anna aus München. = Anna is coming from Munich on Monday.
`);

L('a1-fragen', 'wer?', 'Asking questions', 'Ja/Nein-Fragen und W-Fragen', `
- For a yes or no question, put the verb first: _Kommst du?_ German needs no "do".
- With a question word, that word comes first and the verb is second: _Wo wohnst du?_
- _wer_ means "who" and _wo_ means "where". Don't let them trick you.
- _wohin_ asks "where to", _woher_ asks "where from".
- Answer a negative question with _doch_ if you want to say yes: _Kommst du nicht? Doch!_
| German | English | German | English
| wer | who | was | what
| wo | where | wann | when
| wohin | where to | woher | where from
| warum | why | wie | how
| wie viel | how much | wie viele | how many
e Wie heißen Sie? = What's your name?
? {Wo|Wer|Wie|Was} wohnst du? In Bonn. = Where do you live? In Bonn.
? {Wer|Wo|Wie|Wann} ist das? Das ist Herr Maier. = Who is that? That's Mr Maier.
? {Woher|Wohin|Wo|Wer} kommst du? Aus Italien. = Where do you come from? From Italy.
? {Wohin|Woher|Wo|Wann} gehst du? Nach Hause. = Where are you going? Home.
? {Wann|Wo|Wer|Woher} beginnt der Kurs? Um neun Uhr. = When does the course begin? At nine.
? {Wie|Was|Wer|Wo} alt bist du? = How old are you?
? {Wie viele|Wie viel|Wie|Wer} Kinder haben Sie? = How many children do you have? # Things you can count take wie viele.
? {Warum|Wer|Wohin|Wann} lernst du Deutsch? Ich arbeite in Wien. = Why are you learning German? I work in Vienna.
? Hast du kein Auto? {Doch|Ja|Nein|Nicht}, ich habe ein Auto. = Don't you have a car? Yes I do, I have a car. # doch says yes to a negative question.
? [Was<what>] machst du am Samstag? = What are you doing on Saturday?
> Wohnst | du | in | Berlin = Do you live in Berlin?
> Wo | arbeitet | deine | Frau = Where does your wife work?
> Wie viel | kostet | das | Buch = How much does the book cost?
! *Wer>Wo* ist mein Schlüssel? Auf dem Tisch. = Where is my key? On the table.
& wer=who; wo=where; wann=when; warum=why; wohin=where to
`);

L('a1-akk', 'den', 'The accusative', 'Der Akkusativ', `
- The subject (who does it) is in the **nominative**. The direct object (who or what it is done to) is in the **accusative**.
- Only the masculine changes: _der_ becomes _den_, _ein_ becomes _einen_, _kein_ becomes _keinen_, _mein_ becomes _meinen_.
- Feminine, neuter and plural look the same in both cases.
- After _haben, brauchen, suchen, kaufen, sehen_ and _es gibt_ you need the accusative. After _sein_ you never do.
| | der | die | das | Plural
| Nominativ | der, ein | die, eine | das, ein | die
| Akkusativ | den, einen | die, eine | das, ein | die
e Der Mann kauft den Tisch. = The man buys the table.
e Es gibt hier einen Park. = There is a park here.
? Ich kaufe {den|der|das|die} Tisch. = I'm buying the table. # der Tisch is the object: den.
? Wir suchen {die|der|den|das} Schule. = We're looking for the school.
? Ich brauche {einen|ein|eine|einer} Stift. = I need a pen. # der Stift is the object: einen.
? Das ist {ein|einen|eine|einem} Stift. = That is a pen. # After sein you stay in the nominative.
? Sie hat {ein|einen|eine|einer} Fahrrad. = She has a bicycle.
? Es gibt {keinen|kein|keine|keiner} Kaffee. = There is no coffee. # es gibt takes the accusative.
? {Der|Den|Das|Dem} Hund sieht die Katze. = The dog sees the cat. # The dog does the seeing, so it's the subject.
? {Den|Der|Das|Dem} Film finde ich gut. = I think the film is good. # ich is the subject, so the film is the object, even in first place.
? Hast du [einen<ein>] Bruder? = Do you have a brother?
? Ich lese [das<the>] Buch. = I'm reading the book.
? Er isst [einen<ein>] Apfel. = He's eating an apple.
> Ich | möchte | einen | Kaffee = I'd like a coffee.
! Ich sehe *der>den* Mann. = I see the man.
! Das ist *meinen>mein* Vater. = That's my father. # sein never takes the accusative.
@ case:akk
`);

L('a1-vokal', 'isst', 'Verbs that change', 'Verben mit Vokalwechsel', `
- Some common verbs change their vowel, but only with _du_ and _er/sie/es_.
- _e_ to _i_: _essen, du isst, er isst_. Also _geben, helfen, nehmen, sprechen, treffen_.
- _e_ to _ie_: _lesen, du liest, er liest_. Also _sehen_.
- _a_ to _ä_: _fahren, du fährst, er fährt_. Also _schlafen, tragen_, and _laufen_ (_läuft_).
- _nehmen_ also changes its consonants: _du nimmst, er nimmt_. _wissen_ is special: _ich weiß, du weißt, er weiß_.
| | e, i | e, ie | a, ä
| ich | gebe | sehe | fahre
| du | gibst | siehst | fährst
| er, sie, es | gibt | sieht | fährt
| wir | geben | sehen | fahren
e Er spricht gut Deutsch. = He speaks German well.
? Du {isst|esst|essst|ist} zu schnell. = You eat too fast.
? Mein Bruder {fährt|fahrt|fährst|fahre} nach Rom. = My brother is going to Rome.
? Sie {liest|lest|lesst|liese} jeden Tag die Zeitung. = She reads the newspaper every day.
? {Sprichst|Sprechst|Spricht|Sprecht} du Englisch? = Do you speak English?
? Ich {nehme|nimme|nimmt|nehmen} den Bus. = I'm taking the bus. # ich never changes the vowel.
? Tom {nimmt|nehmt|nimt|nehmen} einen Tee. = Tom is having a tea.
? Ihr {schlaft|schläft|schlafst|schlafen} zu lange. = You all sleep too long. # ihr never changes the vowel.
? Er [hilft<helfen>] seiner Mutter. = He helps his mother.
? [Siehst<sehen>] du den Hund? = Do you see the dog?
? Das Baby [schläft<schlafen>] schon. = The baby is already asleep.
? Ich [weiß<wissen>] es nicht. = I don't know.
? Was [gibt<geben>] es heute zum Essen? = What is there to eat today?
> Mein Vater | läuft | jeden Morgen | durch den Park = My father runs through the park every morning.
! Er *lauft>läuft* sehr schnell. = He runs very fast.
! Wir *sieht>sehen* einen Film. = We're watching a film.
@ verb:praes-irr
`);

L('a1-modal', 'kann', 'can, must, want', 'Modalverben', `
- A modal verb goes in second place, and the other verb goes to the very end in its basic form: _Ich kann heute nicht kommen._
- _ich_ and _er/sie/es_ are the same and have no extra ending: _ich kann, er kann_.
- _dürfen_ is "may, be allowed to", _sollen_ is "should, be supposed to", _müssen_ is "must, have to", _möchten_ is "would like".
- _nicht dürfen_ means "must not". _nicht müssen_ means "don't have to".
| | ich, er | du | wir, sie | ihr
| können | kann | kannst | können | könnt
| müssen | muss | musst | müssen | müsst
| wollen | will | willst | wollen | wollt
| dürfen | darf | darfst | dürfen | dürft
| sollen | soll | sollst | sollen | sollt
| möchten | möchte | möchtest | möchten | möchtet
e Hier darf man nicht rauchen. = You are not allowed to smoke here.
? Ich {kann|könne|kannt|können} gut schwimmen. = I can swim well.
? Er {muss|musst|müsst|müssen} morgen arbeiten. = He has to work tomorrow. # er has no ending with modal verbs.
? {Willst|Will|Wollt|Wollst} du ein Eis? = Do you want an ice cream?
? Hier {darf|muss|will|möchte} man nicht parken. Es ist verboten. = You mustn't park here. It's forbidden. # Forbidden is nicht dürfen.
? Morgen ist Sonntag. Du {musst|darfst|kannst|möchtest} nicht arbeiten. = Tomorrow is Sunday. You don't have to work. # nicht müssen means there is no need.
? Der Arzt sagt, ich {soll|will|mag|möchte} mehr Wasser trinken. = The doctor says I should drink more water. # Someone else tells you to: sollen.
? Ich [möchte<möchten>] einen Tee, bitte. = I'd like a tea, please.
? Wir [können<können>] heute nicht kommen. = We can't come today.
? Ihr [dürft<dürfen>] hier spielen. = You are allowed to play here.
> Ich | muss | heute | lange | arbeiten = I have to work late today.
> Kannst | du | mir | bitte | helfen = Can you help me, please?
> Wir | wollen | am Samstag | ins Theater | gehen = We want to go to the theatre on Saturday.
! Sie *kannt>kann* sehr gut kochen. = She can cook very well.
! Ich will heute Pizza *esse>essen*. = I want to eat pizza today. # The second verb stays in its basic form.
@ verb:modal
`);

L('a1-trenn', 'auf…', 'Verbs that split', 'Trennbare Verben', `
- Verbs like _aufstehen_ have a small stressed front part. In a normal sentence it splits off and goes to the end: _Ich stehe um sieben auf._
- Common splitting parts: _ab, an, auf, aus, ein, mit, vor, zu, zurück, fern_.
- With a modal verb the parts stay together at the end: _Ich muss früh aufstehen._
- Verbs in _be-, ge-, er-, ver-, zer-, ent-, emp-, miss-_ never split: _Ich verstehe dich._
| Verb | Sentence
| anrufen | Ich rufe dich morgen an.
| einkaufen | Wir kaufen am Freitag ein.
| fernsehen | Er sieht jeden Abend fern.
| verstehen | Er versteht mich nicht.
e Wann kommt der Zug an? = When does the train arrive?
? Ich stehe um sieben Uhr {auf|an|aus|ab}. = I get up at seven. # aufstehen
? Der Zug fährt um acht {ab|auf|ein|aus}. = The train leaves at eight. # abfahren
? Rufst du mich morgen {an|auf|ab|zu}? = Will you call me tomorrow? # anrufen
? Wir kaufen im Supermarkt {ein|an|aus|mit}. = We do our shopping at the supermarket. # einkaufen
? Kommst du heute Abend {mit|ein|ab|auf}? = Are you coming along tonight? # mitkommen
? Es ist kalt. Mach bitte das Fenster {zu|ab|mit|ein}! = It's cold. Please close the window! # zumachen
? Ich muss morgen früh {aufstehen|stehe auf|stehen auf|auf stehe}. = I have to get up early tomorrow. # With a modal verb it stays in one piece.
? Er [sieht<fernsehen>] jeden Abend fern. = He watches TV every evening.
? Wir laden viele Freunde [ein<einladen>]. = We're inviting a lot of friends.
> Der Kurs | fängt | um neun Uhr | an = The course starts at nine.
> Ich | rufe | dich | morgen | an = I'll call you tomorrow.
> Wann | stehst | du | am Sonntag | auf = When do you get up on Sunday?
> Du | musst | das Licht | ausmachen = You have to turn off the light.
! Ich *aufstehe>stehe* immer um sechs Uhr auf. = I always get up at six. # The front part is already at the end, so only stehe stays here.
& anfangen=to begin; aufhören=to stop; ankommen=to arrive; abfahren=to depart; mitbringen=to bring along
`);

L('a1-poss', 'mein', 'my, your, his', 'Possessivartikel', `
- The word depends on the **owner**: _mein_ (my), _dein_ (your), _sein_ (his, its), _ihr_ (her), _unser_ (our), _euer_ (your, plural), _ihr_ (their), _Ihr_ (your, polite).
- The ending depends on the **thing owned**, and it is the same as for _ein_: _mein Vater, meine Mutter, meinen Vater_.
- _euer_ loses an _e_ before an ending: _euer Auto, eure Tasche_.
| | der | die | das | Plural
| Nominativ | mein | meine | mein | meine
| Akkusativ | meinen | meine | mein | meine
e Das ist Anna und das ist ihr Bruder. = That's Anna and that's her brother.
? Das ist {meine|mein|meinen|meiner} Mutter. = That's my mother.
? Ist das {dein|deine|deinen|deiner} Hund? = Is that your dog?
? Peter liebt {seine|ihre|sein|ihr} Frau. = Peter loves his wife. # A man owns, so sein-. Frau is die, so -e.
? Maria sucht {ihren|seinen|ihr|ihrer} Schlüssel. = Maria is looking for her key. # A woman owns, so ihr-. der Schlüssel as object, so -en.
? Wir besuchen {unsere|unser|unseren|unserer} Eltern. = We're visiting our parents. # Eltern is plural.
? Kinder, wo ist {eure|euer|euren|eurer} Tasche? = Children, where is your bag? # euer drops an e before the ending.
? Frau Schmidt, ist das {Ihr|ihr|dein|euer} Auto? = Mrs Schmidt, is that your car? # Polite: Ihr with a capital.
? Das Kind spielt mit Lego. Das ist {sein|ihr|seine|ihre} Zimmer. = The child is playing with Lego. This is its room. # das Kind is neuter: sein.
? Ich finde [meine<my>] Brille nicht. = I can't find my glasses. # die Brille is singular in German.
? Hast du [deinen<your>] Pass? = Do you have your passport? # der Pass, accusative.
? Herr und Frau Roth verkaufen [ihr<their>] Haus. = Mr and Mrs Roth are selling their house.
> Unser | neuer Lehrer | kommt | aus Österreich = Our new teacher comes from Austria.
! Lisa besucht *sein>ihre* Oma. = Lisa is visiting her grandma.
! Er sucht *sein>seinen* Hund. = He's looking for his dog.
& my=mein; your (one friend)=dein; his=sein; our=unser; your (friends)=euer; her=ihr
`);

L('a1-imp', 'Komm!', 'Telling people what to do', 'Der Imperativ', `
- To one friend: take the _du_ form and drop _-st_ and _du_: _du kommst, Komm!_ Verbs with _e_ to _i_ keep the change (_Nimm! Lies!_), but _a_ to _ä_ goes back to _a_ (_Fahr!_).
- To several friends: the _ihr_ form without _ihr_: _Kommt!_
- Polite: verb first, then _Sie_: _Kommen Sie!_
- _sein_ is special: _Sei ruhig! Seid ruhig! Seien Sie ruhig!_
- _bitte_ or _mal_ makes it sound friendly.
| | du | ihr | Sie
| kommen | Komm! | Kommt! | Kommen Sie!
| nehmen | Nimm! | Nehmt! | Nehmen Sie!
| fahren | Fahr! | Fahrt! | Fahren Sie!
| sein | Sei! | Seid! | Seien Sie!
e Warte bitte einen Moment! = Please wait a moment!
? Paul, {komm|kommst|kommt|kommen} bitte her! = Paul, come here, please!
? Kinder, {macht|mach|machst|machen} die Tür zu! = Children, close the door!
? Frau Weber, {nehmen Sie|nimm|nehmt|Sie nehmen} bitte Platz! = Mrs Weber, please take a seat!
? Lisa, {nimm|nehm|nimmst|nehmt} den Regenschirm mit! = Lisa, take the umbrella with you!
? Tom, {fahr|fähr|fährst|fahrt} bitte langsam! = Tom, please drive slowly! # The ä goes back to a.
? Max, {sei|bist|seid|bin} bitte leise! = Max, please be quiet!
? Kinder, {seid|sei|sind|seien} nicht so laut! = Children, don't be so loud!
? Anna, [lies<lesen>] bitte den Text! = Anna, please read the text!
? Mia, [gib<geben>] mir bitte das Salz! = Mia, please give me the salt!
? Jungs, [wartet<warten>] auf mich! = Boys, wait for me!
> Rufen | Sie | mich | bitte | an = Please call me. (polite)
> Mach | bitte | das Fenster | auf ~ Mach | das Fenster | bitte | auf = Please open the window!
! Lena, *esst>iss* deine Suppe! = Lena, eat your soup!
& Komm!=du; Kommt!=ihr; Kommen Sie!=Sie; Kommen wir!=wir
`);

L('a1-zeit', 'um 8', 'When? Time words', 'Zeitangaben: um, am, im', `
- _um_ for clock times: _um acht Uhr_.
- _am_ for days, dates and parts of the day: _am Montag, am 3. Mai, am Abend_. The exception is _in der Nacht_.
- _im_ for months and seasons: _im Juli, im Winter_.
- No word at all before a year: _Ich bin 1995 geboren._
- _von … bis_ is "from … to". _vor_ is "to" and _nach_ is "past" on the clock.
- Watch out: _halb acht_ is half past **seven**.
| um | am | im | (nothing)
| um 9 Uhr | am Freitag | im Mai | 2024
| um halb zehn | am Morgen | im Herbst | heute
e Der Film beginnt um Viertel nach acht. = The film starts at quarter past eight.
? Der Kurs beginnt {um|am|im|an} neun Uhr. = The course starts at nine.
? {Am|Im|Um|In} Montag habe ich frei. = On Monday I'm off.
? {Im|Am|Um|An} Winter fahren wir Ski. = In winter we go skiing.
? Mein Geburtstag ist {im|am|um|an} August. = My birthday is in August.
? Mein Geburtstag ist {am|im|um|in} 5. August. = My birthday is on the 5th of August. # A date is a day, so am.
? {In der|Am|Im|Um} Nacht schlafe ich. = At night I sleep. # Night is the exception.
? Ich arbeite von neun {bis|zu|nach|um} fünf. = I work from nine to five.
? Es ist 7:30 Uhr. Es ist {halb acht|halb sieben|halb nach sieben|acht halb}. = It is half past seven. # Half way to eight.
? Es ist 9:15 Uhr. Es ist Viertel {nach|vor|um|bis} neun. = It is quarter past nine.
? [Am<on>] Wochenende schlafe ich lange. = At the weekend I sleep late.
? Er ist {–|in|im|am} 1990 geboren. = He was born in 1990. # Years have no preposition.
> Am Samstag | frühstücken | wir | um elf Uhr = On Saturday we have breakfast at eleven.
! Der Zug kommt *am>um* sieben Uhr. = The train comes at seven.
& 6:30=halb sieben; 7:30=halb acht; 7:15=Viertel nach sieben; 6:45=Viertel vor sieben; 7:10=zehn nach sieben
`);
