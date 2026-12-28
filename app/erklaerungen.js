// „Warum?“ und „Woran erkenne ich es?“ zu einem Schritt. Eigene Texte im
// Rezept gehen vor. Sonst sucht die App satzweise nach bekannten Vorgängen;
// das Warum hat immer eine Quelle. Beim Erkennungszeichen steht dabei, wenn
// es nur Küchenerfahrung ist.
import { evidence } from "./belege.js";

const topic = (name, words, why, sources, sign, signSources = []) => ({
  name,
  words,
  why,
  sources,
  sign,
  signSources,
});

export const topics = [
  topic(
    "Agar-Agar",
    [/agar/, /koch|aufkoch|auflös/],
    "Agar-Agar löst sich erst beim Kochen. Bleibt die Flüssigkeit darunter, wird sie später nicht fest.",
    ["gels"],
    "Gib einen Tropfen auf einen kalten Teller. Er muss nach kurzer Zeit fest werden, denn Agar geliert ab etwa 36 °C.",
  ),
  topic(
    "Gelatine",
    [/gelatine/, /auflös|erwärm|schmelz|unterrühr|einrühr/],
    "Gelatine löst sich schon bei etwa 50 °C. Kochen schadet ihr.",
    ["gelatine"],
    "Die Flüssigkeit ist klar, und du siehst keine Fäden oder Klümpchen mehr.",
  ),
  topic(
    "Mayonnaise",
    [/mayonnaise|aioli/, /rühr|schlag|misch|emulgier|gieß|tropf|mix/],
    "Beim Rühren zerfällt das Öl in winzige Tröpfchen. Das Eigelb hält sie im Wasser fest. Kommt zu viel Öl auf einmal, fehlt dafür das Wasser, und die Masse trennt sich.",
    ["inrae", "allodoc"],
    "Die Masse wird beim Rühren immer dicker, und oben schwimmt kein Öl.",
    ["inrae"],
  ),
  topic(
    "Sahne schlagen",
    [/sahne/, /schlag|steif/],
    "Kaltes Fett hält die Luftbläschen fest. Nimm Sahne mit etwa 5 bis 7 °C und einen kalten Topf. Zu lange geschlagen, wird sie zu Butter.",
    ["handbook", "allodoc"],
    "Schau durch den Deckel, und achte auf den Klang: Er ändert sich, wenn die Sahne fest wird. Stoppe dann.",
    ["handbook"],
  ),
  topic(
    "Eischnee",
    [/eiweiß|eischnee|eiklar/, /schlag|steif/],
    "Fett verhindert, dass Eiweiß steif wird. Topf und Rührbesen müssen fettfrei sein, und es darf kein Eigelb dabei sein.",
    ["handbook"],
    "Beim Herausziehen des Rührbesens bleiben Spitzen stehen.",
  ),
  topic(
    "Hefeteig",
    [
      /hefe|vorteig|(?:brot|pizza)teig/,
      /\bgehen\b|ruhen|aufgehen|auflös|geh(?:zeit|en lassen)/,
    ],
    "Hefe arbeitet am besten warm, bei etwa 32 °C. Ab 45 °C stirbt sie ab, in der Kälte wird sie langsam.",
    ["yeast", "yeastSwap"],
    "Der Teig ist etwa doppelt so groß wie vorher. Das zählt mehr als die Uhr.",
    ["dough"],
  ),
  topic(
    "Backpulver",
    [/backpulver|natron/, /misch|rühr|unterheb|sieb|geb/],
    "Backpulver setzt Gas frei, sobald es feucht wird, und noch einmal in der Hitze. Deshalb kommt der Teig bald in den Ofen.",
    ["raising"],
    "Stich ein Holzstäbchen in die Mitte. Klebt nach dem Backen kein Teig daran, ist der Kuchen fertig.",
  ),
  topic(
    "Anbraten",
    [
      /anbrat|scharf (?:an)?brat|bräun|\bröst/,
      /fleisch|gulasch|steak|hack|braten|gemüse|zwiebel|tofu|pilz|champignon|medaillon|kotelett|ente|hähnchen/,
    ],
    "Röstaromen entstehen erst bei etwa 150 °C an der Oberfläche. Solange dort Wasser verdampft, bleibt es kühler. Tupfe alles trocken, und brate in kleinen Mengen.",
    ["boschAroma"],
    "Es zischt beim Hineinlegen, und die Unterseite wird braun. Sammelt sich Flüssigkeit, war es zu viel auf einmal.",
    ["boschAroma"],
  ),
  topic(
    "Schmoren",
    [
      /schmor|gulasch|rouladen|ragout|pulled pork/,
      /schmor|köchel|gar(?:en|t|zieh)|simmer|koch/,
    ],
    "Zähes Fleisch hat viel Bindegewebe. Bei sanfter Hitze wird daraus über Stunden Gelatine. Das macht das Fleisch zart und die Soße sämig.",
    ["braise", "braisePro"],
    "Das Fleisch lässt sich mit der Gabel leicht auseinanderziehen. Ist es noch fest, braucht es mehr Zeit, nicht mehr Hitze.",
    ["braise"],
  ),
  topic(
    "Fleisch durchgaren",
    [
      /hähnchen|huhn|hühn|pute|geflügel|hackfleisch|frikadelle|bulette/,
      /gar(?:en|t|zieh)|koch|brat|back/,
    ],
    "72 °C in der Mitte für 2 Minuten töten die üblichen Keime ab. Die Farbe allein verrät das nicht sicher.",
    ["bfrCore"],
    "Miss mit einem Thermometer an der dicksten Stelle, ohne den Knochen zu berühren.",
  ),
  topic(
    "Nudeln",
    [/nudel|pasta|spaghetti|penne|tagliatelle/, /koch|garen|abgieß/],
    "Mit viel Wasser und gelegentlichem Rühren kleben Nudeln nicht. Öl im Wasser und kaltes Abspülen schaden, weil dann die Soße schlechter haftet.",
    ["pasta"],
    "Probiere etwa eine Minute vor der Zeit auf der Packung: weich mit etwas Biss.",
    ["pasta"],
  ),
  topic(
    "Klöße",
    [/klöße|kloß|knödel/, /zieh|gar|koch|simmer|wasser/],
    "Klöße sollen im heißen Wasser ziehen, nicht kochen. Sprudelndes Wasser reißt sie auseinander.",
    ["rescue", "handbook"],
    "Das Wasser bewegt sich nur leicht. Brich einen Kloß auf: Er ist auch in der Mitte heiß und nicht mehr teigig.",
  ),
  topic(
    "Mit Stärke binden",
    [/stärke|mehl/, /binden|andick|anrühr|eindick/],
    "Rühre Stärke oder Mehl zuerst mit kaltem Wasser glatt. Direkt in der heißen Soße klumpt sie.",
    ["rescue"],
    "Die Soße kocht kurz auf und überzieht den Rücken eines Löffels.",
  ),
  topic(
    "Schokolade schmelzen",
    [/schokolade|kuvertüre/, /schmelz|zerlass/],
    "Schokolade braucht wenig Hitze. Bosch schmilzt sie im Cookit bei 50 °C, ohne Rühren, dann brennt nichts an.",
    ["handbook"],
    "Alles ist flüssig und glänzt. Schiebe Stücke am Rand mit dem Spatel nach unten.",
  ),
  topic(
    "Fermentieren",
    [
      /ferment|sauerkraut|kimchi|milchsauer/,
      /salz|lake|glas|knet|stampf|steh|ferment/,
    ],
    "Salz und wenig Luft geben Milchsäurebakterien einen Vorsprung. Sie machen das Gemüse so sauer, dass sich schädliche Keime nicht mehr halten.",
    ["ferment"],
    "Alles liegt unter der Lake. Fertig ist es, wenn keine Bläschen mehr aufsteigen und es angenehm sauer schmeckt.",
    ["ferment"],
  ),
];

// Eigene Texte zuerst, sonst höchstens zwei Treffer aus der Sammlung oben.
export function explain(step) {
  const why = step.why?.trim() ?? "";
  const sign = step.sign?.trim() ?? "";
  if (why || sign)
    return [{ name: "", why, sign, sources: [], signSources: [], own: true }];
  const sentences = [
    step.title,
    // Überschrift und Text gehören zusammen: „Gulasch“ / „2 Stunden schmoren“.
    ...step.text.split(/[.!?;\n]+/).map((part) => `${step.title}: ${part}`),
  ].map((part) => part.toLowerCase());
  return topics
    .filter(({ words }) =>
      sentences.some((part) => words.every((word) => word.test(part))),
    )
    .slice(0, 2)
    .map((item) => ({ ...item, own: false }));
}
export const sourceOf = (key) => evidence[key];
