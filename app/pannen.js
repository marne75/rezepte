// Pannenhilfe und Ersatz, jeder Eintrag mit Quelle, in eigenen Worten.
import { fold } from "./modell.js";

const mishap = (title, steps, why, sources, link) => ({
  title,
  steps,
  why,
  sources,
  link,
});

export const mishaps = [
  mishap(
    "Mayonnaise gerinnt",
    [
      "Rühre einen Esslöffel kaltes Wasser ein und schlage kräftig.",
      "Hilft das nicht: Nimm ein frisches Eigelb in ein sauberes Gefäß und rühre die geronnene Masse langsam hinein.",
      "Schwimmt viel Öl oben, gieße es ab und rühre es zum Schluss tropfenweise wieder ein.",
    ],
    "Es war zu viel Öl für das wenige Wasser im Eigelb. Deshalb hilft Wasser.",
    ["allodoc", "inrae"],
    ["#/techniken", "Mehr über Emulsionen"],
  ),
  mishap(
    "Sahne wird körnig",
    [
      "Höre sofort auf zu schlagen.",
      "Erwärme sie sanft im Wasserbad, bis das Fett schmilzt. Kühle sie durch und schlage sie noch einmal, langsamer und mit Pausen zum Nachsehen.",
      "Oder schlage weiter: Dann hast du Butter.",
    ],
    "Zu langes Schlagen drückt die Fetttröpfchen zusammen, und daraus wird Butter.",
    ["allodoc"],
  ),
  mishap(
    "Eiweiß wird nicht steif",
    [
      "Fange mit sauberem, fettfreiem Topf und Rührbesen neu an.",
      "Trenne die Eier kalt und lass das Eiweiß dann auf Raumtemperatur kommen.",
    ],
    "Schon wenig Fett oder Eigelb verhindert den Schaum. Retten lässt sich das Eiweiß dafür nicht, für Rührei aber schon noch.",
    ["handbook"],
  ),
  mishap(
    "Gelee mit Agar bleibt weich",
    [
      "Rühre sehr wenig Agar-Agar in etwas kalte Flüssigkeit.",
      "Gib es zum Gelee und koche alles zusammen noch einmal 1 bis 2 Minuten.",
      "Mach vorher den Tellertest mit einem Tropfen.",
    ],
    "Meist hat es nicht richtig gekocht. Viel Säure schwächt Agar-Agar ebenfalls.",
    ["agar", "gelatine"],
    ["#/texturen", "Mengen ausrechnen"],
  ),
  mishap(
    "Gelee mit Gelatine bleibt weich",
    [
      "Lass ihm Zeit: Über Nacht im Kühlschrank wird es deutlich fester.",
      "Sonst weiche mehr Gelatine ein, erwärme das Gelee auf etwa 50 °C und löse sie darin auf. Nicht kochen.",
      "War rohe Ananas, Kiwi, Papaya oder Feige dabei, hilft mehr Gelatine nicht. Koche die Früchte beim nächsten Mal vorher auf.",
    ],
    "Diese Früchte enthalten roh einen Stoff, der Gelatine zerlegt. Erhitzen schaltet ihn aus.",
    ["gelatine", "gels"],
    ["#/texturen", "Mengen ausrechnen"],
  ),
  mishap(
    "Gelee mit Agar ist zu fest",
    [
      "Erwärme es mit etwas mehr Flüssigkeit, koche es kurz auf und lass es neu fest werden.",
    ],
    "Agar-Agar lässt sich wieder schmelzen, Gelee ist also nicht verloren.",
    ["agar"],
  ),
  mishap(
    "Perlen bekommen keine Haut",
    [
      "Prüfe, ob die Flüssigkeit sehr sauer ist, zum Beispiel Zitrone oder Essig.",
      "Nimm für saure Flüssigkeiten die Perlen in kaltem Öl.",
    ],
    "Alginat funktioniert in Flüssigkeiten unter pH 4 schlecht.",
    ["pearls"],
    ["#/texturen", "Zu den Perlen"],
  ),
  mishap(
    "Soße klumpt",
    [
      "Gieße sie durch ein Sieb und koche sie kurz auf. Oder püriere sie vorsichtig.",
    ],
    "Mehl oder Stärke kam trocken in die heiße Flüssigkeit und hat außen sofort gebunden.",
    ["rescue"],
  ),
  mishap(
    "Soße ist zu dünn",
    [
      "Rühre 1 bis 2 Esslöffel Mehl oder Stärke mit etwas kaltem Wasser glatt.",
      "Gib es unter ständigem Rühren in die köchelnde Soße.",
    ],
    "Kalt angerührt verteilt sich die Stärke, bevor sie in der Hitze bindet.",
    ["rescue"],
  ),
  mishap(
    "Soße ist zu fett",
    [
      "Schöpfe das Fett oben ab.",
      "Oder stelle die Soße kalt. Das Fett wird fest, und du kannst es abheben.",
    ],
    "Fett ist leichter als Wasser und sammelt sich oben.",
    ["rescue"],
  ),
  mishap(
    "Zu salzig",
    [
      "Verdünne mit Wasser, Milch oder Sahne, und dicke bei Bedarf nach.",
      "Oder koche Kartoffel- oder Möhrenstücke etwa 10 Minuten mit und nimm sie wieder heraus.",
      "Ein wenig Zucker, Zitrone oder Essig mildert den Eindruck.",
    ],
    "Am sichersten wirkt Verdünnen, denn das Salz bleibt im Topf. Das Gemüse nimmt nur einen Teil auf.",
    ["seasoning", "rescue"],
  ),
  mishap(
    "Zu scharf",
    [
      "Rühre Sahne, Schmand, Butter oder Kokosmilch ein.",
      "Oder verdünne und serviere Reis oder Brot dazu.",
    ],
    "Der Scharfstoff der Chili löst sich in Fett, nicht in Wasser.",
    ["seasoning"],
  ),
  mishap(
    "Zu süß",
    [
      "Gib etwas Essig oder Zitrone dazu, bei Herzhaftem auch eine Prise Salz. Oder verdünne.",
    ],
    "Säure und Salz gleichen Süße im Geschmack aus.",
    ["seasoning"],
  ),
  mishap(
    "Zu sauer",
    [
      "Heißes: Rühre einen Teelöffel Natron oder Backpulver ein. Es schäumt kurz.",
      "Kaltes: Nimm Joghurt, Schmand oder etwas Honig.",
    ],
    "Natron neutralisiert die Säure. Fang mit weniger an und probiere.",
    ["seasoning"],
  ),
  mishap(
    "Hefeteig geht nicht auf",
    [
      "Stell ihn wärmer und gib ihm mehr Zeit. Er soll sich etwa verdoppeln.",
      "War die Flüssigkeit heißer als 45 °C, ist die Hefe tot. Rühre dann neue Hefe mit lauwarmer Flüssigkeit an und knete sie unter.",
    ],
    "Hefe arbeitet bei etwa 32 °C am besten. Unter 10 °C geht es sehr langsam.",
    ["yeast", "yeastSwap", "dough"],
  ),
  mishap(
    "Klöße zerfallen",
    [
      "Nimm die Hitze herunter, damit das Wasser nicht mehr sprudelt.",
      "Was zerfallen ist, wird mit Speck und Zwiebeln in der Pfanne ein Gröstl.",
    ],
    "Klöße müssen ziehen, nicht kochen.",
    ["rescue"],
  ),
  mishap(
    "Braten ist trocken",
    [
      "Schneide ihn dünn auf und lass die Scheiben ein paar Minuten in der Soße ziehen.",
    ],
    "Die Scheiben nehmen die Soße an und wirken wieder saftig.",
    ["rescue"],
  ),
  mishap(
    "Schmorfleisch ist zäh",
    [
      "Lass es zugedeckt bei sanfter Hitze weiter schmoren, bis die Gabel es leicht auseinanderzieht.",
    ],
    "Das Bindegewebe ist noch nicht zu Gelatine geworden. Das braucht Zeit.",
    ["braise", "braisePro"],
    ["#/techniken", "Mehr übers Schmoren"],
  ),
  mishap(
    "Fleisch wird grau statt braun",
    [
      "Nimm es heraus, gieße die Flüssigkeit ab und heize den Topf neu auf.",
      "Tupfe das Fleisch trocken und brate es in kleineren Mengen.",
    ],
    "Wasser an der Oberfläche hält sie zu kühl. Röstaromen entstehen erst bei etwa 150 °C.",
    ["boschAroma"],
  ),
  mishap(
    "Weißer Belag auf Fermentiertem",
    [
      "Ein dünner, heller Film ist meist Kahmhefe. Schöpfe ihn mit einem sauberen Löffel ab und drücke das Gemüse wieder unter die Lake.",
      "Pelziges oder farbiges ist Schimmel. Dann wirf alles weg.",
    ],
    "Kahmhefe gilt als harmlos, verdirbt aber den Geschmack. Sie wächst, wo Luft an die Oberfläche kommt.",
    ["ferment", "bzfe"],
  ),
];

const swap = (title, options, changes, sources, link) => ({
  title,
  options,
  changes,
  sources,
  link,
});
export const swaps = [
  swap(
    "Gelatine durch Agar-Agar",
    [
      "Nicht im gleichen Gewicht tauschen: Für 1 Liter reichen etwa 4 g Agar-Agar für ein festes Gelee, bei Gelatine sind es etwa 22 g.",
      "Agar-Agar muss 1 bis 2 Minuten kochen.",
    ],
    "Das Gelee wird fester und schmilzt nicht im Mund. Dafür hält es auch lauwarm und ist pflanzlich. Für Sahnecremes ist es heikel, weil es schon ab 36 °C fest wird.",
    ["agar", "gels", "gelatine"],
    ["#/texturen", "Mengen ausrechnen"],
  ),
  swap(
    "Agar-Agar durch Gelatine",
    [
      "Für 1 Liter etwa 10 bis 12 g für ein zartes, 22 g für ein festes Gelee.",
      "Einweichen, bei etwa 50 °C auflösen, nicht kochen.",
    ],
    "Das Gelee wird zarter und schmilzt im Mund. Es ist nicht vegetarisch, braucht den Kühlschrank und mehrere Stunden.",
    ["gelatine"],
    ["#/texturen", "Mengen ausrechnen"],
  ),
  swap(
    "Ein Ei im Teig",
    [
      "1 bis 2 EL Stärke mit 2 bis 3 EL Wasser",
      "1 bis 2 EL Soja- oder Kichererbsenmehl mit 2 bis 3 EL Wasser",
      "Süßes Gebäck: 60 g Apfelmus oder eine halbe zerdrückte Banane",
    ],
    "Je mehr Eier du ersetzt, desto stärker ändert sich das Gebäck. Mehl aus Hülsenfrüchten immer ganz durchbacken.",
    ["baking"],
  ),
  swap(
    "Eischnee",
    ["Flüssigkeit aus der Kichererbsendose aufschlagen"],
    "Der Schaum ist vegan. Verarbeite ihn schnell.",
    ["baking"],
  ),
  swap(
    "Butter",
    [
      "Margarine in gleicher Menge",
      "Im Rührteig: 80 g neutrales Öl statt 100 g Butter, dazu etwa 20 ml mehr Flüssigkeit",
    ],
    "Mit Öl fehlt der Buttergeschmack. Für andere Teige nennt die Quelle kein Verhältnis.",
    ["baking"],
  ),
  swap(
    "Zucker",
    [
      "Oft geht bis zu ein Drittel weniger, ganz ohne Ersatz.",
      "Honig oder Sirup: dafür etwas weniger andere Flüssigkeit",
    ],
    "Geschmack und Krume ändern sich etwas.",
    ["baking"],
  ),
  swap(
    "Ein Teil vom Mehl",
    [
      "Gemahlene Nüsse: dafür etwas weniger Fett im Teig",
      "Haferflocken oder Grieß: bei Bedarf mehr Flüssigkeit",
    ],
    "Ein festes Verhältnis gibt es nicht. Beginne mit einer kleinen Menge.",
    ["baking"],
  ),
  swap(
    "Frische Hefe durch Trockenhefe",
    [
      "Ein halber Würfel (21 g) entspricht einem Päckchen Trockenhefe (7 g). Das reicht für etwa 500 g Mehl.",
      "Umgekehrt genauso.",
    ],
    "Trockenhefe kommt direkt ins Mehl. Frische Hefe rührst du vorher in lauwarmer Flüssigkeit an.",
    ["yeastSwap"],
  ),
  swap(
    "Backpulver durch Hefe",
    ["Das geht nur bei fettarmen Teigen, und der Teig muss gehen."],
    "In Mürbeteig und Rührteig ist Hefe zu aktiv, das Gebäck wird bröselig.",
    ["raising"],
  ),
];

// Sucht in allen Texten eines Eintrags.
export function findHelp(entries, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    const text = fold(
      [
        entry.title,
        entry.why ?? entry.changes,
        ...(entry.steps ?? entry.options),
      ].join(" "),
    );
    return words.every((word) => text.includes(word));
  });
}
