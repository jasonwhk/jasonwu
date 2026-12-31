/* Falscher Hase: the whole story as text.
   A spoken line is   who: easy German (A2) | full German (B1 to B2) | English      "=" repeats the easy German.
   who: n narrator, du the player, or a person in PEOPLE.
   In TALK:  @name [conditions] question   starts a question the player can ask;  #clue [conditions]  answers a clue being shown;
             #*  is the shrug for any other clue;  @hallo is said once, @wieder at later visits.
   Conditions are flag names with commas, ! means not. Every clue found and every question asked (person.name) is also a flag.
   Commands:  +clue id   +flag id   +quiz id   +go scene   +end  */
const PEOPLE = {
  fiete: { name: 'Fiete Petersen', job: 'der Fährmann|ferryman', at: 'hafen', pitch: .6, rate: .85 },
  stelzer: { name: 'Dr. Albrecht Stelzer', job: 'der Museumsleiter|museum director', at: 'museum', pitch: 1.15, rate: .95 },
  wiebke: { name: 'Wiebke Harms', job: 'die Wirtin|innkeeper', at: 'gasthaus', pitch: 1, rate: .98 },
  quast: { name: 'Adele von Quast', job: 'die Sammlerin|collector', at: 'gasthaus', pitch: 1.25, rate: .88 },
  ottilie: { name: 'Ottilie Krumm', job: 'die Konditorin|confectioner', at: 'konditorei', pitch: 1.45, rate: .95 },
  pastor: { name: 'Pastor Lorenzen', job: 'der Pastor|pastor', at: 'kirche', pitch: .8, rate: .85 },
};

const TALK = {};
TALK.ankunft = `
n: Freitagabend. Der Wind ist stark. Ein kleines Schiff bringt dich auf die Insel Hasenoog. | Freitagabend. Bei starkem Wind bringt dich ein kleines Schiff auf die Insel Hasenoog. | Friday evening. In a strong wind, a small ship brings you to the island of Hasenoog.
fiete: Moin! | = | Hello!
+quiz moin
fiete: Gut. Sie sind also von der Versicherung. | Na also. Sie sind demnach die Person von der Versicherung. | Good. So you are the one from the insurance company.
du: Ja. Ich soll den Goldenen Hasen prüfen. | Ja. Ich bin hier, um den Goldenen Hasen zu prüfen. | Yes. I am here to check the Golden Hare.
fiete: Das Wasser steigt. Heute fährt kein Schiff mehr. | Das Wasser steigt. Heute fährt kein Schiff mehr, da können Sie machen, was Sie wollen. | The water is rising. No more ships today, whatever you do.
fiete: Das nächste Schiff fährt morgen früh um sechs Uhr. | Das nächste Schiff legt erst morgen früh um sechs ab. | The next ship leaves tomorrow morning at six.
n: Der Leuchtturm hinter ihm ist dunkel. | Der Leuchtturm hinter ihm ist seltsamerweise dunkel. | The lighthouse behind him is dark. Strange.
fiete: Die Lampe ist kaputt. Gehen Sie jetzt ins Museum. Herr Stelzer wartet. | Die Lampe ist kaputt. Gehen Sie jetzt lieber ins Museum, Herr Stelzer wartet schon auf Sie. | The lamp is broken. Go to the museum now. Mr Stelzer is waiting for you.
+flag start`;

TALK.fiete = `
@hallo
fiete: Moin. | = | Hello.
@wieder
fiete: Sie schon wieder. | Ach, Sie schon wieder. | You again.
@lampe [start] Warum ist der Leuchtturm dunkel? | = | Why is the lighthouse dark?
fiete: Die Lampe ist kaputt. Seit gestern Abend. | Die Lampe ist seit gestern Abend kaputt. | The lamp has been broken since yesterday evening.
fiete: Gehen Sie nicht hinauf. Die Treppe ist gefährlich. | Und gehen Sie bloß nicht hinauf, die Treppe ist gefährlich. | And don't go up there. The stairs are dangerous.
@sage [falsch] Was wissen Sie über den Hasen? | = | What do you know about the hare?
fiete: Der Hase gehört auf die Insel. Er darf nie weggehen. | Der Hase gehört auf diese Insel und darf sie niemals verlassen. | The hare belongs on this island and must never leave it.
fiete: Das sagt die alte Geschichte. In der Kirche gibt es ein Buch. | So steht es in der alten Sage. Das Buch dazu liegt in der Kirche. | That is what the old legend says. The book is in the church.
@alibi [strom] Wo waren Sie gestern Abend um halb neun? | = | Where were you yesterday evening at half past eight?
fiete: Hier am Hafen. Ich habe meine Netze repariert. | Hier am Hafen. Ich habe die ganze Zeit meine Netze geflickt. | Here at the harbour. I was mending my nets.
fiete: Den ganzen Abend. Allein. | Und zwar den ganzen Abend. Allein. | All evening. Alone.
+clue s_fiete
#hafen [s_fiete]
du: Frau von Quast war um halb neun am Hafen. Sie waren nicht da. | Frau von Quast hat um halb neun hier auf Sie gewartet, aber Sie waren nicht da. | Mrs von Quast waited here at half past eight, but you were not here.
fiete: Hm. | = | Hm.
fiete: Gut. Ich war im Leuchtturm. Aber das ist kein Verbrechen. | Na schön. Ich war im Leuchtturm. Aber das ist ja wohl kein Verbrechen. | All right. I was in the lighthouse. But that is hardly a crime.
+flag f_turm
#zettel [handschrift]
du: Sie haben diesen Zettel geschrieben. Das ist Ihre Schrift. | Diesen Zettel haben Sie geschrieben. Ich habe Ihre Schrift auf dem Fahrplan erkannt. | You wrote this note. I know your handwriting from the timetable.
fiete: Ich habe bezahlt. Ein Petersen stiehlt keinen Kuchen. | Ich habe dafür bezahlt. Ein Petersen stiehlt doch keinen Kuchen! | I paid for it. A Petersen does not steal cake.
+flag f_zettel
#zettel
fiete: Ein Zettel. Viele Leute schreiben Zettel. | Ein Zettel. Na und? Zettel schreiben viele. | A note. So what? Lots of people write notes.
#brief
du: Herr Stelzer wollte den Hasen verkaufen. Wussten Sie das? | Herr Stelzer wollte den Hasen heimlich verkaufen. Haben Sie das gewusst? | Mr Stelzer wanted to sell the hare. Did you know that?
fiete: Ja. Ich habe ihn am Telefon gehört. | Ja. Ich habe gehört, wie er am Telefon darüber gesprochen hat. | Yes. I heard him talking about it on the phone.
fiete: Ohne den Hasen kommt das Wasser. Das weiß hier jedes Kind. | Wenn der Hase geht, kommt das Wasser. Das weiß hier jedes Kind. | When the hare goes, the water comes. Every child here knows that.
+flag f_grund
#marzipan
fiete: Marzipan. Nein danke, ich habe schlechte Zähne. | Marzipan? Nein danke, bei meinen Zähnen lieber nicht. | Marzipan. No thanks, not with my teeth.
#himmel
fiete: Ein Hase am Himmel? Der Pastor trinkt zu viel. | Ein Hase am Himmel? Der Pastor sollte weniger trinken. | A hare in the sky? The pastor drinks too much.
n: Fiete sieht dich nicht an. | Dabei sieht Fiete dir nicht in die Augen. | Fiete does not look you in the eye.
#fahrplan
fiete: Ja, den Fahrplan schreibe ich selbst. Jede Woche. | Ja, den Fahrplan schreibe ich jede Woche selbst. | Yes, I write the timetable myself, every week.
#*
fiete: Dazu sage ich nichts. | = | I have nothing to say about that.`;

TALK.schluessel = `
fiete: Sie haben gute Augen. | Sie haben gute Augen, das muss ich Ihnen lassen. | You have good eyes, I'll give you that.
fiete: Hier ist der Schlüssel für den Leuchtturm. Gehen Sie hinauf. | Hier ist der Schlüssel zum Leuchtturm. Gehen Sie hinauf und sehen Sie selbst nach. | Here is the key to the lighthouse. Go up and see for yourself.
+flag turm`;

TALK.museum1 = `
stelzer: Guten Abend, guten Abend! Ich bin Doktor Stelzer. Ich leite das Museum. | Guten Abend, guten Abend! Doktor Stelzer mein Name, ich leite dieses Museum. | Good evening, good evening! I am Doctor Stelzer. I run this museum.
stelzer: Und das ist er: der Goldene Hase, 400 Jahre alt. | Und da steht er: der Goldene Hase, vierhundert Jahre alt und aus reinem Gold. | And there he is: the Golden Hare, 400 years old.
stelzer: Morgen feiern wir das Hasenfest. Dann kommt die ganze Insel. | Morgen feiern wir das Hasenfest, zu dem die ganze Insel kommt. | Tomorrow we celebrate the Hare Festival. The whole island comes.
du: Darf ich den Hasen in die Hand nehmen? | Dürfte ich den Hasen einmal in die Hand nehmen? | May I hold the hare?
stelzer: Natürlich. Aber bitte vorsichtig! | Selbstverständlich. Aber bitte seien Sie vorsichtig! | Of course. But please be careful!
n: Tippe auf den Hasen. | = | Tap the hare.
+flag pruefen`;

TALK.falsch = `
n: Du nimmst den Hasen in die Hand. Er ist sehr leicht. | Du nimmst den Hasen in die Hand. Für Gold ist er viel zu leicht. | You pick up the hare. It is far too light for gold.
n: Er ist weich. Er riecht nach Mandeln. | Er fühlt sich weich an und riecht nach Mandeln. | It feels soft. It smells of almonds.
n: Ein Stück vom Ohr fehlt. Hier war eine Maus. | Am linken Ohr fehlt ein Stück. Offenbar war hier eine Maus hungrig. | A piece of the ear is missing. A mouse was here.
+quiz stoff
stelzer: Marzipan? Aber das ist ja ein falscher Hase! | Marzipan? Das heißt ja, das ist ein falscher Hase! | Marzipan? But then this is a false hare!
stelzer: Ich verstehe das nicht. Gestern Nachmittag war der echte Hase noch hier! | Das verstehe ich nicht. Gestern Nachmittag stand hier noch der echte Hase! | I don't understand. Yesterday afternoon the real hare was still here!
du: Rufen Sie die Polizei an. | Dann rufen Sie bitte die Polizei. | Call the police, please.
stelzer: Die Polizei kommt vom Festland. Heute Nacht fährt kein Schiff. | Die Polizei müsste vom Festland kommen, und heute Nacht fährt kein Schiff mehr. | The police come from the mainland, and there is no ship tonight.
n: Morgen um sechs fährt das erste Schiff. Der Dieb ist noch auf der Insel. | Das erste Schiff fährt morgen um sechs. Bis dahin kann auch der Dieb die Insel nicht verlassen. | The first ship leaves at six tomorrow. Until then the thief is stuck on the island too.
+clue marzipan
+flag falsch`;

TALK.stelzer = `
@hallo
stelzer: Schrecklich, schrecklich! Mein armer Hase! | Das ist ja schrecklich! Mein armer Hase! | Terrible, terrible! My poor hare!
@wieder
stelzer: Haben Sie den Hasen gefunden? | Haben Sie den Hasen schon gefunden? | Have you found the hare yet?
@wert [falsch] Wie viel ist der Hase wert? | = | How much is the hare worth?
stelzer: Vierhunderttausend Euro. Und Sie müssen bezahlen. | Vierhunderttausend Euro. Und bezahlen muss das leider Ihre Versicherung. | Four hundred thousand euros. And your insurance has to pay, I'm afraid.
n: Er sieht gar nicht so traurig aus. | Besonders traurig sieht er dabei nicht aus. | He does not look all that sad about it.
@verkauf [falsch] Wollte jemand den Hasen kaufen? | Hat schon einmal jemand versucht, den Hasen zu kaufen? | Has anyone tried to buy the hare?
stelzer: Nein, nie! Wir verkaufen den Hasen nicht. Niemals! | Nein, nie! Der Hase wird nicht verkauft. Niemals! | No, never! The hare is not for sale. Not ever!
+clue s_stelzer
@abend [strom] Wo waren Sie gestern Abend? | = | Where were you yesterday evening?
stelzer: Ich habe im Gasthaus gegessen. Um halb acht bin ich nach Hause gegangen. | Ich habe im Gasthaus gegessen und bin um halb acht nach Hause gegangen. | I ate at the inn. At half past seven I went home.
stelzer: Um neun war ich schon im Bett. Bei diesem Wetter! | Um neun lag ich schon im Bett, bei dem Wetter! | By nine I was already in bed, in this weather!
#marzipan
stelzer: Nur Ottilie Krumm macht hier Marzipan. Fragen Sie sie! | Marzipan macht hier nur Ottilie Krumm. Am besten fragen Sie die! | Only Ottilie Krumm makes marzipan here. You should ask her!
#gaestebuch
stelzer: Frau von Quast? Ja, vielleicht war sie hier. Ich kenne nicht jeden Gast. | Frau von Quast? Mag sein, dass sie hier war. Ich kann mir nicht jeden Gast merken. | Mrs von Quast? She may have been here. I can't know every guest.
#brief [!plan]
du: Das ist Ihr Brief. Frau von Quast sollte den Hasen am Samstag mitnehmen. | Diesen Brief haben Sie geschrieben. Frau von Quast sollte den Hasen am Samstag mitnehmen. | This is your letter. Mrs von Quast was to take the hare away on Saturday.
stelzer: Das Museum hat kein Geld mehr. Das Dach ist kaputt. Ich hatte Angst. | Das Museum hat kein Geld mehr, und das Dach ist undicht. Ich wusste nicht, was ich tun sollte. | The museum has no money left, and the roof leaks. I was desperate.
stelzer: Ich wollte den Hasen verkaufen. Danach wollte ich die Versicherung anrufen. | Ich wollte den Hasen verkaufen und ihn danach der Versicherung als gestohlen melden. | I wanted to sell the hare, and afterwards call the insurance and say it was stolen.
stelzer: Aber ich habe ihn nicht! Jemand war schneller als ich. | Aber ich schwöre Ihnen, ich habe ihn nicht! Jemand ist mir zuvorgekommen. | But I don't have it! Someone was faster than me.
+clue plan
#brief
stelzer: Bitte zeigen Sie das niemandem! | Bitte zeigen Sie das bloß niemandem! | Please don't show that to anyone!
#s_stelzer
stelzer: Ja, das habe ich gesagt. Und? | Ja, das habe ich gesagt. Haben Sie etwa einen Beweis für das Gegenteil? | Yes, I said that. Can you prove otherwise?
#*
stelzer: Damit habe ich nichts zu tun. | Damit habe ich nun wirklich nichts zu tun. | That has nothing to do with me.`;

TALK.wiebke = `
@hallo
wiebke: Moin! Kommen Sie herein, Sie sind ja ganz nass! | Moin! Kommen Sie schnell herein, Sie sind ja völlig durchnässt! | Hello! Come in, you're soaking wet!
wiebke: Der Hase ist weg? Das weiß schon die ganze Insel. | Dass der Hase weg ist, weiß schon die ganze Insel. | The hare is gone? The whole island knows already.
@wieder
wiebke: Na, möchten Sie einen Tee? | Na, darf ich Ihnen einen Tee bringen? | Well, would you like some tea?
@abend [falsch] Was ist gestern Abend passiert? | = | What happened yesterday evening?
wiebke: Um sieben haben alle hier gegessen. Es gab Falschen Hasen. | Um sieben haben alle hier gegessen. Es gab Falschen Hasen, wie jeden Donnerstag. | At seven everyone ate here. We had Falscher Hase.
du: Einen falschen Hasen? | Wie bitte? Einen falschen Hasen? | Sorry? A false hare?
wiebke: So heißt das Essen! Das ist Hackfleisch mit einem Ei in der Mitte. | So heißt das Gericht! Das ist ein Hackbraten, in dessen Mitte ein Ei steckt. | That's the name of the dish! It is meatloaf with an egg in the middle.
wiebke: Und dann war das Licht aus. Um halb neun. Auf der ganzen Insel! | Und dann ist um halb neun auf der ganzen Insel der Strom ausgefallen. | And then the lights went out. At half past eight. On the whole island!
+quiz uhr
wiebke: Genau. Nach dreißig Minuten war das Licht wieder an. | Genau. Eine halbe Stunde später ging das Licht wieder an. | Exactly. Thirty minutes later the light was back on.
+clue strom
@wer [strom] Wer war um halb neun hier? | Wer war hier, als das Licht ausging? | Who was here when the lights went out?
wiebke: Ottilie, der Pastor und ich. Wir haben Karten gespielt. | Ottilie, der Pastor und ich. Wir saßen am Tisch und haben Karten gespielt. | Ottilie, the pastor and me. We were playing cards.
wiebke: Herr Stelzer war schon weg. Frau von Quast auch. Und Fiete war gar nicht da. | Herr Stelzer und Frau von Quast waren schon gegangen, und Fiete ist gar nicht erst gekommen. | Mr Stelzer and Mrs von Quast had already gone, and Fiete never came at all.
+clue s_wiebke
@strom [strom] Wo kann man das Licht für die ganze Insel ausmachen? | Von wo aus kann man der ganzen Insel den Strom abstellen? | Where can you switch off the lights for the whole island?
wiebke: Im Leuchtturm. Dort sind die Schalter für alle Häuser. | Vom Leuchtturm aus. Dort befinden sich die Schalter für sämtliche Häuser. | In the lighthouse. The switches for all the houses are there.
wiebke: Aber dort ist nur Fiete. Und der macht so etwas nicht. | Aber da kommt nur Fiete hinein, und der würde so etwas nie tun. | But only Fiete goes in there, and he would never do such a thing.
+clue schalter
@pastor [rechnung] Trinkt der Pastor viel Kaffee? | = | Does the pastor drink a lot of coffee?
wiebke: Kaffee! Ha! Er trinkt Pharisäer. | Kaffee! Dass ich nicht lache! Pharisäer trinkt er. | Coffee! Ha! He drinks Pharisäer.
wiebke: Das ist Kaffee mit Rum. Oben ist Sahne, und man riecht den Rum nicht. | Das ist Kaffee mit Rum. Durch die Sahne obendrauf riecht man den Rum nicht. | That is coffee with rum. The cream on top hides the smell.
#marzipan
wiebke: Das ist Ottilies Marzipan! Das beste an der Nordsee. | Das ist eindeutig Ottilies Marzipan, das beste an der ganzen Nordsee! | That is Ottilie's marzipan! The best on the North Sea.
#rechnung
wiebke: Vier Pharisäer, ja. Danach geht der Pastor immer ein bisschen langsam. | Vier Pharisäer, ganz recht. Danach geht der Pastor immer etwas langsamer nach Hause. | Four Pharisäer, yes. After that the pastor always walks home a little slowly.
#s_quast
wiebke: Noch nie im Museum? Sie fragt mich jeden Tag nach dem Hasen! | Sie war angeblich noch nie im Museum? Dabei fragt sie mich täglich nach dem Hasen! | Never been to the museum? She asks me about the hare every day!
#zettel
wiebke: Ein Dieb mit Geld! So etwas gibt es nur auf Hasenoog. | Ein Dieb, der bezahlt! So etwas gibt es auch nur auf Hasenoog. | A thief who pays! Only on Hasenoog.
#*
wiebke: Davon weiß ich nichts. Aber ich höre gern zu! | Davon weiß ich leider nichts. Aber erzählen Sie ruhig weiter! | I know nothing about that. But I love to listen!`;

TALK.quast = `
@hallo
quast: Guten Abend. Adele von Quast, aus Hamburg. | Guten Abend. Mein Name ist Adele von Quast, ich komme aus Hamburg. | Good evening. Adele von Quast, from Hamburg.
@wieder
quast: Ja, bitte? | Ja, bitte? Sie wünschen? | Yes, please?
@warum [falsch] Warum sind Sie auf der Insel? | Was führt Sie auf die Insel? | What brings you to the island?
quast: Ich mache Urlaub. Die Luft ist gut für mich. | Ich mache hier Urlaub, weil mir die Seeluft guttut. | I am on holiday. The sea air is good for me.
@museum [falsch] Kennen Sie den Goldenen Hasen? | = | Do you know the Golden Hare?
quast: Den Hasen? Nein. Ich war noch nie im Museum. | Diesen Hasen? Nein. Ich habe das Museum noch nie betreten. | The hare? No. I have never been in the museum.
+clue s_quast
@koffer [koffer] Ihr Koffer ist sehr groß. Was ist darin? | Ihr Koffer ist ja riesig. Was ist denn darin? | Your suitcase is very big. What is in it?
quast: Nichts! Er ist leer. | Gar nichts! Er ist leer. | Nothing! It is empty.
n: Wer macht mit einem leeren Koffer Urlaub? | Wer fährt denn mit einem leeren Koffer in den Urlaub? | Who goes on holiday with an empty suitcase?
#gaestebuch [!hafen]
du: Sie waren gestern im Museum. Hier steht Ihr Name. | Sie waren gestern im Museum. Hier im Gästebuch steht Ihr Name. | You were in the museum yesterday. Here is your name in the guest book.
quast: Oh. Das ist mir peinlich. | Oh. Das ist mir jetzt wirklich peinlich. | Oh. This is embarrassing.
quast: Ja, ich wollte den Hasen kaufen. Ich sammle Hasen. Ich habe schon dreihundert! | Ja, ich wollte den Hasen kaufen. Ich sammle nämlich Hasen und besitze schon dreihundert Stück! | Yes, I wanted to buy the hare. I collect hares. I already have three hundred!
du: Wo waren Sie gestern um halb neun? | Und wo waren Sie gestern um halb neun? | And where were you yesterday at half past eight?
quast: Am Hafen. Ich wollte mit dem Fährmann sprechen, über meinen schweren Koffer. | Am Hafen. Ich wollte mit dem Fährmann besprechen, wie mein schwerer Koffer aufs Schiff kommt. | At the harbour. I wanted to talk to the ferryman about my heavy suitcase.
quast: Aber er war nicht da. Ich habe eine halbe Stunde im Regen gewartet! | Aber er war nicht da, obwohl ich eine halbe Stunde lang im Regen gewartet habe! | But he was not there. I waited in the rain for half an hour!
+clue hafen
#brief
quast: Ich habe noch nichts bezahlt! Ich will nur einen echten Hasen. | Bezahlt habe ich noch nichts! Und ich will selbstverständlich nur den echten Hasen. | I have not paid anything yet! And I only want the real hare.
#marzipan
quast: Marzipan? Für Marzipan bezahle ich keine dreihunderttausend Euro. | Marzipan? Dafür gebe ich doch keine dreihunderttausend Euro aus! | Marzipan? I'm not paying three hundred thousand euros for marzipan!
n: Dreihunderttausend? Woher kennt sie einen Preis? | Dreihunderttausend? Woher kennt sie denn einen Preis? | Three hundred thousand? How does she know a price?
#s_quast
quast: Das habe ich gesagt. Haben Sie einen Beweis? | Das habe ich gesagt, ja. Können Sie mir etwas anderes beweisen? | I said that, yes. Do you have any proof?
#*
quast: Das interessiert mich nicht. | Das interessiert mich nicht im Geringsten. | That does not interest me.`;

TALK.ottilie = `
@hallo
ottilie: Willkommen! Möchten Sie ein Stück Torte? | Willkommen! Darf ich Ihnen ein Stück Torte anbieten? | Welcome! Would you like a piece of cake?
@wieder
ottilie: Noch ein Stück Torte? | Darf es noch ein Stück Torte sein? | Another piece of cake?
@fest [falsch] Was machen Sie für das Hasenfest? | Was bereiten Sie für das Hasenfest vor? | What are you making for the Hare Festival?
ottilie: Jedes Jahr mache ich einen Hasen aus Marzipan. Er sieht genauso aus wie der echte. | Ich mache jedes Jahr einen Hasen aus Marzipan, der dem echten zum Verwechseln ähnlich sieht. | Every year I make a hare out of marzipan. It looks just like the real one.
ottilie: Er steht jetzt im Kühlraum. Die Tür bleibt bis morgen zu. | Er steht jetzt im Kühlraum, und die Tür bleibt bis morgen zu. | It is in the cold room now. The door stays shut until tomorrow.
+clue s_ottilie
@abend [strom] Wo waren Sie gestern Abend? | = | Where were you yesterday evening?
ottilie: Im Gasthaus. Ich habe beim Kartenspiel gewonnen. | Im Gasthaus. Beim Kartenspielen habe ich alle geschlagen. | At the inn. I won at cards.
ottilie: Meine Tür war offen. Hier macht niemand die Tür zu. | Meine Ladentür war nicht abgeschlossen. Das macht hier niemand. | My shop door was not locked. Nobody locks doors here.
#marzipan [!zettel]
du: Ist das Ihr Marzipan? | Könnte das Ihr Marzipan sein? | Is this your marzipan?
ottilie: Ja! Das ist das Ohr von meinem Hasen! | Ja! Das ist doch das Ohr meines Hasen! | Yes! That is my hare's ear!
n: Sie läuft in den Kühlraum. Dann ruft sie laut. | Sie läuft in den Kühlraum, und kurz darauf hörst du einen Schrei. | She runs into the cold room. Then you hear a shout.
ottilie: Er ist weg! Und hier liegen vierzig Euro und ein Zettel! | Er ist verschwunden! Stattdessen liegen hier vierzig Euro und ein Zettel! | It is gone! And here are forty euros and a note!
+clue zettel
n: Ein Dieb, der bezahlt. Wer macht so etwas? | Ein Dieb, der für seine Beute bezahlt. Wer tut denn so etwas? | A thief who pays. Who does that?
#zettel
ottilie: Vierzig Euro! Der Hase kostet nur fünfunddreißig. | Vierzig Euro! Dabei kostet der Hase bloß fünfunddreißig. | Forty euros! The hare only costs thirty-five.
#rezept
ottilie: Pst! Das Rezept ist von meiner Großmutter. | Pst! Das Rezept stammt von meiner Großmutter und ist streng geheim. | Shh! The recipe is my grandmother's.
#*
ottilie: Das kenne ich nicht. Ist es essbar? | Das sagt mir nichts. Kann man das essen? | I don't know that. Can you eat it?`;

TALK.pastor = `
@hallo
pastor: Guten Abend, mein Kind. Suchen Sie Ruhe? | Guten Abend, mein Kind. Suchen Sie hier etwas Ruhe? | Good evening, my child. Are you looking for peace and quiet?
@wieder
pastor: Die Tür ist immer offen. | Meine Tür steht Ihnen immer offen. | My door is always open.
@abend [falsch] Was haben Sie gestern Abend gemacht? | = | What did you do yesterday evening?
pastor: Ich war im Gasthaus. Ich habe nur Kaffee getrunken. | Ich war im Gasthaus und habe dort ausschließlich Kaffee getrunken. | I was at the inn. I drank only coffee.
pastor: Kurz nach neun bin ich nach Hause gegangen. Ich habe nichts gesehen. | Kurz nach neun habe ich mich auf den Heimweg gemacht. Gesehen habe ich nichts. | Shortly after nine I went home. I saw nothing.
+clue s_pastor
@fiete [falsch] Kennen Sie Fiete gut? | = | Do you know Fiete well?
pastor: Oh ja. Er kommt jeden Tag und liest das alte Buch. | Oh ja. Er kommt täglich hierher, um in dem alten Buch zu lesen. | Oh yes. He comes every day and reads the old book.
pastor: Er hat Angst um die Insel. | Er macht sich große Sorgen um die Insel. | He is worried about the island.
#rechnung [!himmel]
du: Sie haben nicht nur Kaffee getrunken. Hier ist die Rechnung. | Laut dieser Rechnung haben Sie nicht nur Kaffee getrunken. | According to this bill you did not drink only coffee.
pastor: Oje. Vier Pharisäer. Bitte sagen Sie das nicht der Gemeinde! | Oje. Vier Pharisäer. Bitte erzählen Sie das nicht meiner Gemeinde! | Oh dear. Four Pharisäer. Please don't tell my congregation!
pastor: Gut, ich habe etwas gesehen. Aber niemand glaubt mir. | Also gut, ich habe etwas gesehen. Aber das glaubt mir ja doch niemand. | All right, I did see something. But nobody will believe me.
pastor: Am Himmel stand ein Hase. Er war größer als die Kirche! | Am Himmel stand ein Hase, und zwar größer als diese Kirche! | There was a hare in the sky. It was bigger than the church!
pastor: Nach einer Minute war er wieder weg. | Nach einer Minute ist er wieder verschwunden. | After a minute it was gone again.
+clue himmel
#legende
pastor: Die Geschichte ist alt. Aber das Wasser ist noch älter. | Die Sage ist alt, aber das Wasser ist noch viel älter. | The legend is old. But the water is even older.
#marzipan
pastor: Marzipan? Sehr gern! Oh, das ist ein Beweis? | Marzipan? Da sage ich nicht nein! Ach so, das ist ein Beweisstück? | Marzipan? I'd love some! Oh, it's evidence?
#*
pastor: Darüber muss ich in Ruhe nachdenken. | Darüber müsste ich erst einmal in Ruhe nachdenken. | I must think about that in peace.`;

TALK.licht = `
n: Klick. Klick. Klick. Die große Lampe geht an. | Klick, klick, klick. Langsam geht die große Lampe an. | Click. Click. Click. The big lamp comes on.
+go himmel
n: Draußen ist Nebel. Und im Nebel steht ein riesiger Hase. | Draußen liegt dichter Nebel. Und mitten im Nebel steht ein riesiger Hase. | Outside there is fog. And in the fog stands a giant hare.
+quiz schatten
n: Du siehst zur Lampe. Direkt davor steht der Goldene Hase. Der echte. | Du drehst dich zur Lampe um. Direkt davor steht der Goldene Hase, und zwar der echte. | You turn to the lamp. Right in front of it stands the Golden Hare. The real one.
n: Er ist schwer. Er ist aus Gold. Kein Mandelduft. | Er ist schwer, er ist aus Gold, und er duftet kein bisschen nach Mandeln. | It is heavy. It is gold. It does not smell of almonds at all.
+clue hase
+flag lampe`;

TALK.finale = `
n: Es ist Mitternacht. Alle sitzen im Gasthaus. Der Goldene Hase steht auf dem Tisch. | Mitternacht. Alle haben sich im Gasthaus versammelt, und auf dem Tisch steht der Goldene Hase. | Midnight. Everyone has gathered at the inn. The Golden Hare stands on the table.
wiebke: Der Hase! Wer hat ihn genommen? | Da ist er ja! Aber wer hat ihn denn nun genommen? | The hare! But who took it?
du: Ich erkläre es Ihnen. | Das werde ich Ihnen jetzt erklären. | I will explain it to you.
+quiz wer
+quiz warum
+quiz betrug
fiete: Ja. Ich war es. | Ja. Ich bin es gewesen. | Yes. It was me.
fiete: Um halb neun habe ich den Strom ausgemacht. Dann habe ich die Hasen getauscht. | Um halb neun habe ich den Strom abgestellt und dann im Dunkeln die Hasen vertauscht. | At half past eight I switched off the power. Then I swapped the hares.
fiete: Im Leuchtturm war er sicher. Aber dann war er plötzlich am Himmel! | Im Leuchtturm war er sicher. Doch als die Lampe anging, war er plötzlich am Himmel! | He was safe in the lighthouse. But then, suddenly, he was in the sky!
pastor: Also war der Hase am Himmel echt! Ich trinke wieder Pharisäer! | Dann gab es den Hasen am Himmel also wirklich! Darauf einen Pharisäer! | So the hare in the sky was real! I'll drink a Pharisäer to that!
stelzer: Und ich? Ich habe doch nichts verkauft. | Und was wird aus mir? Verkauft habe ich doch gar nichts! | And me? I didn't actually sell anything!
wiebke: Sie sagen jetzt besser nichts mehr, Herr Doktor. | Sie sind jetzt besser still, Herr Doktor. | You had better say nothing more, Doctor.
n: Jetzt musst du deinen Bericht schreiben. | Nun musst du nur noch deinen Bericht für die Versicherung schreiben. | Now you have to write your report.
+quiz bericht`;

TALK.ende_a = `
n: Du schreibst alles auf, auch Fietes Namen. | Du schreibst alles auf und verschweigst auch Fietes Namen nicht. | You write everything down, including Fiete's name.
n: Fiete muss vierzig Stunden im Museum arbeiten. Er bleibt danach einfach dort. | Fiete muss zur Strafe vierzig Stunden im Museum arbeiten. Danach bleibt er einfach dort. | As a punishment, Fiete has to work forty hours in the museum. After that he simply stays.
+go morgen
fiete: Vierzig Stunden mit dem Hasen. Das ist keine Strafe. | Vierzig Stunden mit dem Hasen? Das nenne ich keine Strafe. | Forty hours with the hare. That is no punishment.
wiebke: Und ich leite jetzt das Museum. Donnerstags gibt es dort Falschen Hasen! | Und das Museum leite ab heute ich. Donnerstags wird dort Falscher Hase serviert! | And I run the museum now. On Thursdays there will be Falscher Hase!
+end a`;
TALK.ende_b = `
n: Du schreibst: Der Goldene Hase hat die Insel nie verlassen. | Du schreibst, der Goldene Hase habe die Insel nie verlassen. | You write: the Golden Hare never left the island.
n: Das ist die Wahrheit. Nur nicht die ganze. | Das ist die Wahrheit, wenn auch nicht die ganze. | That is the truth. Just not all of it.
+go morgen
fiete: Danke. Für Sie ist die Fähre immer kostenlos. | Danke. Sie fahren ab heute umsonst mit meiner Fähre, Ihr Leben lang. | Thank you. For you, the ferry is always free.
ottilie: Und das Marzipan auch! Nur das Ohr fehlt. | Und das Marzipan bekommen Sie auch! Es fehlt ja nur ein Ohr. | And so is the marzipan! It is only missing an ear.
+end b`;

/* things to look at: name, English, box in the 480 x 480 picture, then lines */
const THINGS = {
  hafen: [
    ['fahrplan', 'der Fahrplan|timetable', 24, 214, 74, 84, `
n: Der Fahrplan ist mit der Hand geschrieben. | Der Fahrplan ist von Hand geschrieben. | The timetable is written by hand.
+clue fahrplan`],
    ['netz', 'das Netz|net', 330, 366, 104, 52, `
n: Ein altes Netz. Es ist voller Löcher. | Ein altes Fischernetz voller Löcher. | An old fishing net, full of holes.
n: Hier hat lange niemand etwas repariert. | Daran hat schon lange niemand mehr etwas geflickt. | Nobody has mended this for a long time.`],
    ['leuchtturm', 'der Leuchtturm|lighthouse', 372, 96, 62, 150, `
n: Der Leuchtturm ist dunkel. Das ist gefährlich für die Schiffe. | Der Leuchtturm ist dunkel, was für die Schiffe gefährlich ist. | The lighthouse is dark. That is dangerous for ships.`],
  ],
  museum: [
    ['hase', 'der Hase|hare', 186, 190, 108, 104, ''],
    ['gaestebuch', 'das Gästebuch|guest book', 24, 270, 90, 60, `
n: Du liest die letzte Seite. | Du liest, was auf der letzten Seite steht. | You read the last page.
+clue gaestebuch`],
    ['papierkorb', 'der Papierkorb|wastepaper basket', 108, 342, 66, 84, `
n: Im Papierkorb liegt ein Brief. Er ist zerrissen. | Im Papierkorb liegt ein zerrissener Brief. | There is a torn letter in the wastepaper basket.
+quiz brief
+clue brief`],
    ['alarm', 'die Alarmanlage|alarm system', 40, 110, 56, 66, `
n: Die Alarmanlage braucht Strom. Ohne Strom ist sie stumm. | Die Alarmanlage funktioniert nur, solange es Strom gibt. | The alarm system needs power. Without power it is silent.`],
    ['schild', 'das Schild|sign', 196, 336, 90, 46, `
n: Das Schild hat Herr Stelzer geschrieben: „Bitte nicht berühren!“ | Auf dem Schild steht in Herrn Stelzers Schrift: „Bitte nicht berühren!“ | Mr Stelzer wrote the sign: "Please do not touch!"`],
  ],
  gasthaus: [
    ['rechnung', 'die Rechnung|bill', 226, 246, 48, 60, `
n: Eine Rechnung von gestern Abend. Oben steht: Pastor Lorenzen. | Eine Rechnung von gestern Abend, ausgestellt auf Pastor Lorenzen. | A bill from yesterday evening. At the top it says: Pastor Lorenzen.
+clue rechnung`],
    ['koffer', 'der Koffer|suitcase', 398, 344, 66, 74, `
n: Ein großer Koffer. Er ist ganz leicht. | Ein riesiger Koffer, der erstaunlich leicht ist. | A huge suitcase. It is surprisingly light.
+flag koffer`],
    ['karte', 'die Speisekarte|menu', 20, 122, 72, 96, `
n: Heute gibt es Fischsuppe, Bratkartoffeln und Rote Grütze. | Auf der Karte stehen heute Fischsuppe, Bratkartoffeln und Rote Grütze. | Today there is fish soup, fried potatoes and red berry pudding.`],
  ],
  konditorei: [
    ['rezept', 'das Rezept|recipe', 36, 138, 72, 82, `
n: Ein Rezept für Marzipan. Ottilie hat es geschrieben. | Ein Marzipanrezept, das Ottilie selbst aufgeschrieben hat. | A recipe for marzipan. Ottilie wrote it.
+clue rezept`],
    ['kuehlraum', 'der Kühlraum|cold room', 366, 128, 92, 210, `
n: Die Tür ist kalt. Dahinter ist es minus zwei Grad. | Die Tür fühlt sich eiskalt an. Dahinter herrschen minus zwei Grad. | The door is cold. Behind it, it is minus two degrees.`],
    ['torte', 'die Torte|cake', 60, 270, 92, 66, `
n: Eine Friesentorte mit Sahne und Pflaumen. Du darfst jetzt nicht essen. Du arbeitest. | Eine Friesentorte mit Sahne und Pflaumenmus. Leider bist du im Dienst. | A Frisian cake with cream and plums. Sadly, you are on duty.`],
  ],
  kirche: [
    ['buch', 'das Buch|book', 40, 250, 92, 66, `
n: Das alte Buch ist offen. Jemand hat diese Seite oft gelesen. | Das alte Buch ist aufgeschlagen. Diese Seite ist offenbar oft gelesen worden. | The old book is open. Someone has read this page many times.
+clue legende`],
    ['schiff', 'das Schiff|ship', 176, 40, 130, 84, `
n: Ein kleines Schiff hängt an der Decke. Die Seeleute haben es der Kirche geschenkt. | An der Decke hängt ein Modellschiff, das Seeleute der Kirche geschenkt haben. | A model ship hangs from the ceiling. Sailors gave it to the church.`],
    ['fenster', 'das Fenster|window', 376, 104, 74, 136, `
n: Im Fenster ist ein goldener Hase über dem blauen Wasser. | Das Fenster zeigt einen goldenen Hasen, der über dem blauen Wasser steht. | The window shows a golden hare standing above the blue water.`],
  ],
  turm: [
    ['logbuch', 'das Logbuch|logbook', 26, 296, 100, 66, `
n: Fietes Logbuch. Die letzte Seite ist von gestern. | Fietes Logbuch, zuletzt gestern Abend benutzt. | Fiete's logbook. The last page is from yesterday.
+clue logbuch
+quiz er`],
    ['schalter', 'die Schalter|switches', 354, 236, 104, 96, `
n: Drei Schalter für die große Lampe. An der Wand hängt eine Anleitung. | Drei Schalter für die große Lampe, daneben hängt eine Anleitung. | Three switches for the big lamp. There are instructions on the wall.
+quiz schalter`],
    ['tuch', 'das Tuch|cloth', 178, 130, 126, 160, `
n: Ein Tuch hängt über der Lampe. Darunter ist es ganz dunkel. | Über der Lampe hängt ein Tuch, unter dem man nichts erkennen kann. | A cloth hangs over the lamp. It is too dark to see anything under it.
n: Du nimmst das Tuch weg. Jetzt brauchst du Licht. | Du ziehst das Tuch herunter. Jetzt fehlt nur noch das Licht. | You take the cloth away. Now you need light.
+flag tuch`],
  ],
};

/* the notebook. kind s = something a person said, d = a thing. paper: how it is drawn when opened. */
const CLUES = {
  marzipan: { kind: 'd', icon: 'marzipan', name: 'das Marzipan|marzipan', text: 'Der Hase im Museum ist aus Marzipan. Ein Stück vom Ohr fehlt. | Der Hase im Museum besteht aus Marzipan. Am Ohr fehlt ein Stück. | The hare in the museum is made of marzipan. A piece of the ear is missing.' },
  s_stelzer: { kind: 's', who: 'stelzer', name: 'Dr. Stelzer|', text: '„Wir verkaufen den Hasen nicht. Niemals!“ | „Der Hase wird nicht verkauft. Niemals!“ | "The hare is not for sale. Not ever!"' },
  strom: { kind: 's', who: 'wiebke', name: 'Wiebke: das Licht|the light', text: '„Um halb neun war das Licht aus. Nach dreißig Minuten war es wieder an.“ | „Um halb neun ist der Strom ausgefallen. Eine halbe Stunde später ging das Licht wieder an.“ | "At half past eight the lights went out. Thirty minutes later they were back on."' },
  s_wiebke: { kind: 's', who: 'wiebke', name: 'Wiebke: die Gäste|the guests', text: '„Ottilie, der Pastor und ich haben Karten gespielt. Herr Stelzer, Frau von Quast und Fiete waren nicht da.“ | „Ottilie, der Pastor und ich haben Karten gespielt. Herr Stelzer und Frau von Quast waren schon gegangen, und Fiete ist gar nicht erst gekommen.“ | "Ottilie, the pastor and I were playing cards. Mr Stelzer, Mrs von Quast and Fiete were not there."' },
  schalter: { kind: 's', who: 'wiebke', name: 'Wiebke: die Schalter|the switches', text: '„Im Leuchtturm sind die Schalter für alle Häuser. Aber dort ist nur Fiete.“ | „Die Schalter für sämtliche Häuser befinden sich im Leuchtturm. Aber da kommt nur Fiete hinein.“ | "The switches for all the houses are in the lighthouse. But only Fiete goes in there."' },
  s_quast: { kind: 's', who: 'quast', name: 'Frau von Quast|', text: '„Ich war noch nie im Museum.“ | „Ich habe das Museum noch nie betreten.“ | "I have never been in the museum."' },
  hafen: { kind: 's', who: 'quast', name: 'Frau von Quast: der Hafen|the harbour', text: '„Um halb neun war ich am Hafen. Der Fährmann war nicht da.“ | „Ich habe um halb neun am Hafen gewartet, aber der Fährmann war nicht da.“ | "At half past eight I was at the harbour. The ferryman was not there."' },
  s_ottilie: { kind: 's', who: 'ottilie', name: 'Ottilie Krumm|', text: '„Mein Hase aus Marzipan steht im Kühlraum.“ | „Mein Marzipanhase, der dem echten zum Verwechseln ähnlich sieht, steht im Kühlraum.“ | "My marzipan hare is in the cold room. It looks just like the real one."' },
  s_pastor: { kind: 's', who: 'pastor', name: 'Pastor Lorenzen|', text: '„Ich habe nur Kaffee getrunken. Ich habe nichts gesehen.“ | „Ich habe ausschließlich Kaffee getrunken. Gesehen habe ich nichts.“ | "I drank only coffee. I saw nothing."' },
  himmel: { kind: 's', who: 'pastor', name: 'Pastor Lorenzen: der Himmel|the sky', text: '„Kurz nach neun stand ein Hase am Himmel. Er war größer als die Kirche!“ | „Kurz nach neun stand am Himmel ein Hase, und zwar größer als diese Kirche!“ | "Shortly after nine there was a hare in the sky. It was bigger than the church!"' },
  s_fiete: { kind: 's', who: 'fiete', name: 'Fiete Petersen|', text: '„Um halb neun war ich am Hafen. Den ganzen Abend, allein.“ | „Ich war den ganzen Abend am Hafen und habe meine Netze geflickt. Allein.“ | "I was at the harbour all evening, mending my nets. Alone."' },
  plan: { kind: 's', who: 'stelzer', name: 'Dr. Stelzer: der Plan|the plan', text: '„Ich wollte den Hasen verkaufen und dann die Versicherung anrufen. Aber jemand war schneller.“ | „Ich wollte den Hasen verkaufen und ihn danach als gestohlen melden. Aber jemand ist mir zuvorgekommen.“ | "I wanted to sell the hare and then report it to the insurance as stolen. But someone was faster."' },
  gaestebuch: { kind: 'd', icon: 'buch', name: 'das Gästebuch|guest book', paper: 'quast', sheet: 'Donnerstag, 11 Uhr\nEin wunderbarer Hase! Ich komme bald wieder.\nA. von Quast, Hamburg', text: 'Frau von Quast war am Donnerstag im Museum. | Im Gästebuch steht, dass Frau von Quast am Donnerstag im Museum war. | Thursday, 11 o\'clock. "A wonderful hare! I will be back soon. A. von Quast, Hamburg."' },
  brief: { kind: 'd', icon: 'brief', name: 'der Brief|letter', paper: 'stelzer', sheet: 'Liebe Frau von Quast,\nam Samstag nehmen Sie den Hasen mit. Niemand darf davon erfahren, bevor das Schiff abfährt.\nIhr A. Stelzer', text: 'Herr Stelzer hat diesen Brief geschrieben und dann zerrissen. | Diesen Brief hat Herr Stelzer geschrieben und anschließend zerrissen. | "Dear Mrs von Quast, on Saturday you will take the hare with you. Nobody may find out before the ship leaves. Yours, A. Stelzer." Mr Stelzer wrote this letter and then tore it up.' },
  rechnung: { kind: 'd', icon: 'rechnung', name: 'die Rechnung|bill', paper: 'wiebke', sheet: 'Pastor Lorenzen\n1 Falscher Hase  12,50\n4 Pharisäer  26,00\nZusammen  38,50 €', text: 'Der Pastor hat gestern vier Pharisäer getrunken. | Demnach hat der Pastor gestern vier Pharisäer getrunken. | The pastor drank four Pharisäer yesterday.' },
  zettel: { kind: 'd', icon: 'zettel', name: 'der Zettel|note', paper: 'fiete', sheet: 'Für den Hasen.\nTut mir leid.\n40 Euro', text: 'Der Zettel und das Geld waren im Kühlraum. | Der Zettel lag zusammen mit dem Geld im Kühlraum. | "For the hare. I am sorry. 40 euros." The note and the money were in the cold room.' },
  fahrplan: { kind: 'd', icon: 'fahrplan', name: 'der Fahrplan|timetable', paper: 'fiete', sheet: 'Fähre Hasenoog\nMontag bis Freitag 7 und 17 Uhr\nSamstag 6 Uhr\nBei Sturm: nein.', text: 'Fiete schreibt den Fahrplan mit der Hand. | Der Fahrplan ist von Fiete mit der Hand geschrieben. | Monday to Friday at 7 and 17. Saturday at 6. In a storm: no. Fiete writes the timetable by hand.' },
  rezept: { kind: 'd', icon: 'rezept', name: 'das Rezept|recipe', paper: 'ottilie', sheet: 'Marzipan\n500 g Mandeln\n250 g Zucker\nRosenwasser, viel Liebe', text: 'Ottilies Rezept für Marzipan. | Das Marzipanrezept, von Ottilie aufgeschrieben. | 500 g almonds, 250 g sugar, rose water, a lot of love. Ottilie\'s recipe for marzipan.' },
  legende: { kind: 'd', icon: 'buch', name: 'die Sage|legend', paper: 'druck', sheet: 'Im Jahr 1634 kam die große Flut. Nur ein Hügel blieb trocken. Darauf saß ein Hase.\nSolange der Hase auf der Insel bleibt, bleibt die Insel über dem Wasser.', text: 'Fiete liest dieses Buch jeden Tag. | Dieses Buch wird von Fiete täglich gelesen. | In 1634 the great flood came. Only one hill stayed dry, and on it sat a hare. As long as the hare stays on the island, the island stays above the water. Fiete reads this book every day.' },
  logbuch: { kind: 'd', icon: 'buch', name: 'das Logbuch|logbook', paper: 'fiete', sheet: 'Donnerstag\n20.30 Uhr: Strom aus.\n20.45 Uhr: Im Museum. Ich habe ihn!\n21.05 Uhr: Er steht jetzt vor der Lampe. Sie ist heiß, aber sie ist kaputt, sage ich allen.', text: 'Fiete war am Donnerstag im Museum. | Aus dem Logbuch geht hervor, dass Fiete am Donnerstag im Museum war. | Thursday. 20:30: power off. 20:45: in the museum. I have him! 21:05: he is standing in front of the lamp now. It is hot, but I tell everyone it is broken.' },
  hase: { kind: 'd', icon: 'hase', name: 'der Goldene Hase|the Golden Hare', text: 'Der echte Hase war im Leuchtturm. | Der echte Hase war im Leuchtturm versteckt. | The real hare was hidden in the lighthouse.' },
};

/* questions about the German. right: number of the right option. why is shown after a wrong try. Options can hold easy|full|English */
const QUIZ = {
  moin: { ask: 'Was sagst du? | Was antwortest du? | What do you answer?', opts: ['Gute Nacht!', 'Moin!', 'Guten Appetit!'], right: 1,
    why: 'An der Nordsee sagt man den ganzen Tag „Moin“. | An der Nordsee sagt man zu jeder Tageszeit „Moin“. | On the North Sea coast people say "Moin" at any time of day. "Gute Nacht" is only for bedtime, "Guten Appetit" is for meals.' },
  stoff: { ask: 'Woraus ist der Hase? | Woraus besteht der Hase? | What is the hare made of?', opts: ['aus Gold||of gold', 'aus Holz||of wood', 'aus Marzipan||of marzipan'], right: 2,
    why: 'Er ist leicht und weich, und er riecht nach Mandeln. | Er ist leicht und weich und duftet nach Mandeln. | It is light and soft and smells of almonds (Mandeln).' },
  uhr: { kind: 'uhr', ask: 'Wann war das Licht aus? Wähle die richtige Uhr. | Wann ist das Licht ausgegangen? Wähle die richtige Uhr. | When did the lights go out? Choose the right clock.', opts: ['9:30', '8:30', '9:00', '8:00'], right: 1,
    why: '„Halb neun“ ist eine halbe Stunde vor neun. | „Halb neun“ bedeutet: eine halbe Stunde vor neun. | "Halb neun" means half way to nine, so 8:30 and not 9:30.' },
  brief: { kind: 'bau', ask: 'Setze den Brief zusammen. | Setze den zerrissenen Brief wieder zusammen. | Put the torn letter back together.',
    easy: { start: 'Liebe Frau von Quast,', orders: [['am Samstag', 'nehmen', 'Sie', 'den Hasen', 'mit.']] },
    full: { start: 'Liebe Frau von Quast, am Samstag nehmen Sie den Hasen mit.', orders: [['Niemand', 'darf', 'davon', 'erfahren,', 'bevor', 'das Schiff', 'abfährt.']] },
    why: 'Der Satz beginnt mit „am Samstag“, das Verb steht auf Platz zwei. „Mit“ steht am Ende. | Nach „darf“ steht der Infinitiv am Ende. Nach „bevor“ steht das Verb ganz hinten. | Easy: the sentence starts with "am Samstag", the verb comes second and "mit" goes to the end. Full: after "darf" the infinitive closes its clause, and after "bevor" the verb goes last.' },
  schrift: { kind: 'schrift', ask: 'Wer hat den Zettel geschrieben? | Von wem stammt der Zettel? | Who wrote the note?', opts: ['stelzer', 'ottilie', 'fiete'], right: 2,
    why: 'Sieh dir die Buchstaben genau an. | Vergleiche die Buchstaben noch einmal genau. | Compare the letters again. Look at the thin strokes.' },
  er: { ask: '„Er steht jetzt vor der Lampe.“ Was ist „er“? | „Er steht jetzt vor der Lampe.“ Worauf bezieht sich „er“? | "Er steht jetzt vor der Lampe." What is "er"?', opts: ['die Flasche', 'der Hase', 'das Netz'], right: 1,
    why: '„Er“ steht für ein Wort mit „der“. | „Er“ kann nur ein maskulines Nomen ersetzen. | "Er" can only stand for a der word. Die Flasche would be "sie", das Netz would be "es".' },
  schalter: { kind: 'schalter', ask: 'Drücken Sie zuerst den mittleren Schalter. Dann drücken Sie den rechten. Der linke kommt zum Schluss. | Der linke Schalter darf erst gedrückt werden, nachdem der rechte gedrückt worden ist. Vorher muss man jedoch den mittleren drücken. | First press the middle switch. Then press the right one. The left one comes last.', order: [1, 2, 0],
    why: 'Links, Mitte, rechts: Lies die Anleitung noch einmal. | Lies noch einmal genau, was zuerst kommt. | Read it again. zuerst = first, dann = then, zum Schluss = last. nachdem = after, vorher = before that.' },
  schatten: { ask: 'Warum ist der Hase am Himmel so groß? | Wie kommt der riesige Hase an den Himmel? | Why is there such a big hare in the sky?', opts: ['Weil der Pastor zu viel getrunken hat.||Because the pastor drank too much.', 'Weil der Hase vor der Lampe steht.||Because the hare is standing in front of the lamp.', 'Weil Ottilie einen großen Hasen gebacken hat.||Because Ottilie baked a big hare.'], right: 1,
    why: 'Du hast heute keinen Pharisäer getrunken, und du siehst den Hasen auch. | Du hast keinen einzigen Pharisäer getrunken und siehst den Hasen trotzdem. | You have not had a single Pharisäer, and you can see the hare too. It is a shadow (der Schatten).' },
  wer: { kind: 'satz', ask: '… hat den Goldenen Hasen genommen. | = | … took the Golden Hare.', opts: ['Dr. Stelzer', 'Frau von Quast', 'Der Pastor', 'Fiete', 'Ottilie', 'Wiebke'], right: 3,
    why: 'Denk an den Zettel und an das Logbuch. | Denk noch einmal an den Zettel und das Logbuch. | Think of the note and the logbook.' },
  warum: { kind: 'satz', ask: 'Fiete hat es gemacht, weil … | Fiete hat es getan, weil … | Fiete did it because …', opts: ['er viel Geld brauchte.||he needed a lot of money.', 'er Angst um die Insel hatte.|er die Insel vor dem Wasser schützen wollte.|he was afraid for the island and wanted to protect it.', 'er Marzipan liebt.||he loves marzipan.'], right: 1,
    why: 'Er hat vierzig Euro bezahlt. Geld ist nicht der Grund. Denk an das alte Buch. | Wer vierzig Euro hinterlässt, dem geht es nicht ums Geld. Denk an die Sage. | He left forty euros, so it is not about money. Think of the legend.' },
  betrug: { kind: 'satz', ask: 'Und Herr Stelzer wollte … | Und Herr Stelzer hatte vor, … | And Mr Stelzer wanted …', opts: ['den Hasen verkaufen und dann Geld von der Versicherung nehmen.|den Hasen zu verkaufen und dann die Versicherung zu betrügen.|to sell the hare and then cheat the insurance.', 'den Hasen im Leuchtturm verstecken.|den Hasen im Leuchtturm zu verstecken.|to hide the hare in the lighthouse.', 'mit Frau von Quast Urlaub machen.|mit Frau von Quast in den Urlaub zu fahren.|to go on holiday with Mrs von Quast.'], right: 0,
    why: 'Denk an seinen Plan. | Denk an das, was er dir gestanden hat. | Think of the plan he admitted to you.' },
  bericht: { kind: 'wahl', ask: 'Was schreibst du? | Was schreibst du in deinen Bericht? | What do you write in your report?', opts: ['Fiete hat den Hasen genommen.|Der Hase wurde von Fiete Petersen genommen.|Fiete took the hare.', 'Der Hase hat die Insel nie verlassen.|Der Hase hat die Insel zu keiner Zeit verlassen.|The hare never left the island.'] },
};

const PLACES = {
  hafen: { name: 'der Hafen|harbour', in: 'am Hafen', who: ['fiete'] },
  museum: { name: 'das Museum|museum', in: 'im Museum', who: ['stelzer'] },
  gasthaus: { name: 'das Gasthaus|inn', in: 'im Gasthaus', who: ['wiebke', 'quast'] },
  konditorei: { name: 'die Konditorei|cake shop', in: 'in der Konditorei', who: ['ottilie'] },
  kirche: { name: 'die Kirche|church', in: 'in der Kirche', who: ['pastor'] },
  turm: { name: 'der Leuchtturm|lighthouse', in: 'im Leuchtturm', who: [] },
};

/* the next useful step: first line whose conditions hold */
const HINTS = [
  ['!start', 'Sprich mit Fiete. | = | Talk to Fiete.', 'hafen'],
  ['!pruefen', 'Geh ins Museum. | = | Go to the museum.', 'museum'],
  ['!falsch', 'Sieh dir den Hasen an. | Sieh dir den Hasen genauer an. | Take a closer look at the hare.', 'museum'],
  ['!strom', 'Frag Wiebke nach gestern Abend. | Frag Wiebke, was gestern Abend passiert ist. | Ask Wiebke about yesterday evening.', 'gasthaus'],
  ['!zettel', 'Zeig Ottilie das Marzipan. | = | Show Ottilie the marzipan.', 'konditorei'],
  ['!gaestebuch', 'Lies das Gästebuch im Museum. | = | Read the guest book in the museum.', 'museum'],
  ['!brief', 'Sieh in den Papierkorb im Museum. | Wirf einen Blick in den Papierkorb im Museum. | Look in the wastepaper basket in the museum.', 'museum'],
  ['!plan', 'Zeig Herrn Stelzer seinen Brief. | = | Show Mr Stelzer his letter.', 'museum'],
  ['!hafen', 'Zeig Frau von Quast das Gästebuch. | = | Show Mrs von Quast the guest book.', 'gasthaus'],
  ['!rechnung', 'Im Gasthaus liegt eine Rechnung. | Im Gasthaus liegt eine interessante Rechnung. | There is a bill at the inn.', 'gasthaus'],
  ['!himmel', 'Zeig dem Pastor die Rechnung. | = | Show the pastor the bill.', 'kirche'],
  ['!s_fiete', 'Frag Fiete: Wo war er um halb neun? | Frag Fiete, wo er um halb neun war. | Ask Fiete where he was at half past eight.', 'hafen'],
  ['!f_turm', 'Frau von Quast war auch am Hafen. Sag das Fiete. | Zeig Fiete, was Frau von Quast über den Hafen gesagt hat. | Show Fiete what Mrs von Quast said about the harbour.', 'hafen'],
  ['!fahrplan', 'Lies den Fahrplan am Hafen. | Sieh dir den Fahrplan am Hafen an. | Read the timetable at the harbour.', 'hafen'],
  ['!handschrift', 'Öffne im Notizbuch den Zettel. Wer hat ihn geschrieben? | Öffne im Notizbuch den Zettel und vergleiche die Schrift. | Open the note in your notebook and compare the handwriting.', ''],
  ['!f_zettel', 'Zeig Fiete den Zettel. | = | Show Fiete the note.', 'hafen'],
  ['!f_grund', 'Zeig Fiete den Brief von Herrn Stelzer. | = | Show Fiete Mr Stelzer\'s letter.', 'hafen'],
  ['!logbuch', 'Geh zum Leuchtturm und lies das Logbuch. | = | Go to the lighthouse and read the logbook.', 'turm'],
  ['!tuch', 'Nimm das Tuch von der Lampe. | = | Take the cloth off the lamp.', 'turm'],
  ['!lampe', 'Mach die große Lampe an. | Schalte die große Lampe ein. | Switch on the big lamp.', 'turm'],
  ['', 'Geh ins Gasthaus. Alle warten. | Geh ins Gasthaus, alle warten schon auf dich. | Go to the inn. Everyone is waiting.', 'gasthaus'],
];
if (typeof module !== 'undefined') module.exports = { PEOPLE, TALK, THINGS, CLUES, QUIZ, PLACES, HINTS };
