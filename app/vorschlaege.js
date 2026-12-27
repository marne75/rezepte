// Vorschläge für Werkzeug, Stufe, Temperatur und Dauer aus „So gelingt's“ in
// der Bosch-Gebrauchsanleitung 8001382968 (MCC9555D..). Gleicher Stand wie
// src/cooking-tables.ts; ein Test vergleicht beide.
// Nur was dort steht, wird vorgeschlagen. Fleisch und Fisch fehlen bewusst.

const chop =
  /zerkleiner|hack(?:en|t)|klein\s?schneid|würfel|häcksel|mix(?:en|t)/;
const boil = /koch|gar(?:en|t|zieh)/;
const melt = /schmelz|zerlass/;
const grate = /raspel|reib|hobel/;
const slice = /in (?:dünne |dicke |feine )?scheiben|hobel/;

const row = (subject, words, tool, speed, temperature, seconds, rest) => ({
  subject,
  words,
  device: {
    tool,
    speed: speed?.[0] ?? null,
    temperatureC: temperature?.[0] ?? null,
    seconds: seconds?.[0] ?? null,
  },
  ranges: { speed, temperature, seconds },
  ...rest,
});
const M = 60;
const knife = "Universalmesser";
const stirrer = "3D-Rührer";
const whisk = "Zwillings-Rührbesen";
const none = "Ohne Werkzeug";
const disc = "Zerkleinerungsaufsatz";

export const suggestions = [
  row(
    "Zwiebeln zerkleinern",
    [/zwiebel|schalotte/, chop],
    knife,
    [14],
    null,
    [5, 15],
    {
      task: "zwiebelnHacken",
      scope: "50 bis 500 g",
      hint: "In etwa 10 g große Stücke schneiden, Deckel mit Messbecher.",
      page: 52,
    },
  ),
  row(
    "Petersilie zerkleinern",
    [/petersilie/, chop],
    knife,
    [18],
    null,
    [5, 50],
    {
      task: "petersilie",
      scope: "10 bis 100 g",
      hint: "Nur trockene Blätter, Deckel mit Messbecher.",
      page: 52,
    },
  ),
  row(
    "Parmesan zerkleinern",
    [/parmesan/, /zerkleiner|reib|hack|mahl/],
    knife,
    [18],
    null,
    [30, 60],
    {
      task: "parmesan",
      scope: "100 bis 500 g",
      hint: "In 2 cm große Stücke schneiden, Deckel mit Messbecher.",
      page: 52,
    },
  ),
  row(
    "Mandeln zerkleinern",
    [/mandeln/, /zerkleiner|hack|mahl(?:en|t)/],
    knife,
    [18],
    null,
    [10, 60],
    {
      note: ["mandeln", { mandeln: 200 }],
      scope: "50 bis 1000 g",
      hint: "Bei 200 g: 10 bis 15 Sekunden grob, 40 bis 60 Sekunden sehr fein.",
      page: 52,
    },
  ),
  row(
    "Suppe pürieren",
    [/suppe|gemüse|alles/, /pürier|fein mixen/],
    knife,
    [16, 18],
    null,
    [30, 120],
    {
      task: "suppePuerieren",
      scope: "500 bis 3000 g",
      hint: "Deckel schließen. Vorsicht, heiß.",
      page: 52,
    },
  ),
  row(
    "Zwiebeln anbraten",
    [/zwiebel|schalotte/, /anbrat|andünst|anschwitz|dünst|glasig/],
    stirrer,
    [1],
    [140, 160],
    [15 * M, 20 * M],
    {
      task: "zwiebelnAnbraten",
      scope: "bis 500 g",
      hint: "In wenig Fett, Deckel ohne Messbecher.",
      page: 69,
    },
  ),
  row(
    "Butter schmelzen",
    [/butter/, melt],
    stirrer,
    [2],
    [60],
    [5 * M, 10 * M],
    {
      task: "butterSchmelzen",
      scope: "100 g",
      hint: "Deckel schließen.",
      page: 65,
    },
  ),
  row(
    "Schokolade schmelzen",
    [/schokolade|kuvertüre/, melt],
    none,
    null,
    [50],
    [20 * M, 30 * M],
    {
      task: "schokoladeSchmelzen",
      scope: "200 g",
      hint: "In kleinen Stücken, ohne Deckel, zwischendurch mit dem Spatel schieben.",
      page: 65,
    },
  ),
  row(
    "Sahne schlagen",
    [/sahne/, /schlag(?:en|e)\b|aufschlag|steif/],
    whisk,
    [4],
    null,
    [1 * M, 7 * M],
    {
      cream: true,
      scope: "200 bis 800 ml",
      hint: "Sahne gut gekühlt, durch den Deckel beobachten.",
      page: 57,
    },
  ),
  row(
    "Eischnee schlagen",
    [/eiweiß|eischnee|eiklar/, /schlag|steif/],
    whisk,
    [5],
    null,
    [5 * M, 12 * M],
    {
      note: ["eischnee", { weiss: 4 }],
      scope: "3 bis 12 Eiweiß",
      hint: "Topf und Rührbesen müssen fettfrei sein.",
      page: 58,
    },
  ),
  row(
    "Mayonnaise rühren",
    [/mayonnaise/, /rühr|schlag|misch|emulgier/],
    whisk,
    [7],
    null,
    [6 * M, 15 * M],
    {
      note: ["mayonnaise", { eigelb: 2, oel: 500 }],
      scope: "2 Eigelb mit 500 ml Öl",
      hint: "Bindung zwischendurch prüfen.",
      page: 57,
    },
  ),
  row(
    "Rührteig rühren",
    [/rührteig|kuchenteig|teig rühren/, /rühr|vermeng|misch|verarbeit/],
    knife,
    [12],
    null,
    [2 * M],
    {
      task: "ruehrteig",
      scope: "500 bis 2000 g Teig",
      hint: "Alle Zutaten zusammen, Deckel mit Messbecher.",
      page: 56,
    },
  ),
  row(
    "Pfannkuchenteig rühren",
    [/pfannkuchen|crêpe|eierkuchen/, /rühr|vermeng|misch|verquirl/],
    knife,
    [12],
    null,
    [1 * M, 2 * M],
    {
      task: "pfannkuchenteig",
      scope: "500 bis 2000 g Teig",
      hint: "Deckel mit Messbecher.",
      page: 56,
    },
  ),
  row(
    "Waffelteig rühren",
    [/waffel/, /rühr|vermeng|misch|verquirl/],
    knife,
    [12],
    null,
    [1 * M, 2 * M],
    {
      task: "waffelteig",
      scope: "500 bis 2000 g Teig",
      hint: "Deckel mit Messbecher.",
      page: 56,
    },
  ),
  row(
    "Milchreis kochen",
    [/milchreis/, /koch|quell|gar/],
    stirrer,
    [4],
    [95],
    [25 * M, 40 * M],
    {
      task: "milchreis",
      scope: "500 bis 2000 ml Milch",
      hint: "Deckel ohne Messbecher.",
      page: 67,
    },
  ),
  row(
    "Nudeln kochen",
    [/nudeln|pasta|spaghetti|penne|fusilli/, boil],
    none,
    null,
    [98],
    null,
    {
      task: "nudelnKochen",
      scope: "500 bis 2500 ml Wasser",
      hint: "Deckel ohne Messbecher. Das Handbuch nennt keine Dauer, nimm die Zeit von der Packung.",
      page: 67,
    },
  ),
  row(
    "Reis kochen",
    [/(?<!milch)\breis\b|basmati|jasminreis/, boil],
    none,
    null,
    [98],
    null,
    {
      task: "reisKochen",
      scope: "500 bis 2500 ml Wasser",
      hint: "Deckel ohne Messbecher. Das Handbuch nennt keine Dauer, nimm die Zeit von der Packung.",
      page: 67,
    },
  ),
  row("Kartoffeln kochen", [/kartoffeln/, boil], none, null, [99], null, {
    task: "salzkartoffelnKochen",
    scope: "500 bis 2500 ml Wasser",
    hint: "Deckel ohne Messbecher. Das Handbuch nennt keine Dauer, Garzustand prüfen.",
    page: 67,
  }),
  row(
    "Eier weich kochen",
    [/\beier\b/, /weich.{0,12}koch|weichgekocht/],
    none,
    null,
    [99],
    [15 * M, 17 * M],
    {
      task: "eierWeich",
      scope: "1 bis 10 Eier, 2000 bis 2500 ml Wasser",
      hint: "Eier im Dampfgareinsatz, Deckel mit Messbecher.",
      page: 68,
    },
  ),
  row(
    "Eier hart kochen",
    [/\beier\b/, /hart.{0,12}koch|hartgekocht/],
    none,
    null,
    [99],
    [18 * M, 21 * M],
    {
      task: "eierHart",
      scope: "1 bis 10 Eier, 2000 bis 2500 ml Wasser",
      hint: "Eier im Dampfgareinsatz, Deckel mit Messbecher.",
      page: 68,
    },
  ),
  row(
    "Klöße garen",
    [/klöße|knödel/, /koch|gar|zieh|simmer/],
    none,
    null,
    [95],
    [25 * M, 30 * M],
    {
      task: "kloesseSimmern",
      scope: "500 bis 2500 ml Wasser",
      hint: "Klöße erst ins heiße Wasser geben, Deckel mit Messbecher.",
      page: 65,
    },
  ),
  row(
    "Eintopf aufwärmen",
    [/eintopf/, /aufwärm|erwärm|erhitz/],
    stirrer,
    [4],
    [75],
    [20 * M, 45 * M],
    {
      task: "eintopfAufwaermen",
      scope: "500 bis 3000 ml",
      hint: "Deckel schließen.",
      page: 66,
    },
  ),
  row(
    "Milch erwärmen",
    [/milch(?!reis)/, /aufwärm|erwärm|erhitz/],
    stirrer,
    [4],
    [90],
    [10 * M, 15 * M],
    {
      task: "milchAufwaermen",
      scope: "500 bis 3000 ml",
      hint: "Deckel schließen.",
      page: 66,
    },
  ),
  ...[
    ["Käse", /käse|gouda|emmentaler/, "raspelnKaeseGrob"],
    ["Äpfel", /äpfel|apfel/, "raspelnAepfelGrob"],
    ["Kartoffeln", /kartoffeln/, "raspelnKartoffelnGrob"],
    ["Sellerie", /sellerie/, "raspelnSellerieGrob"],
    ["Karotten", /karotte|möhre/, null],
  ].map(([name, food, task]) =>
    row(`${name} raspeln`, [food, grate], disc, [6], null, null, {
      task,
      note: task ? undefined : ["raspelnGrob", { karotte: 500 }],
      scope: "bis 1000 g",
      hint: "Wenderaspelscheibe, Seite 2 grob oder Seite 4 fein. Nur mit dem Stopfer nachschieben.",
      page: 58,
    }),
  ),
  ...[
    ["Gurken", /gurke/, 6, "schneidenGurkenDick"],
    ["Karotten", /karotte|möhre/, 6, "schneidenKarottenDick"],
    ["Lauch", /lauch|porree/, 9, "schneidenLauchDick"],
    ["Kartoffeln", /kartoffeln/, 6, "schneidenKartoffelnDick"],
    ["Kohl", /(?<!blumen)kohl(?!rabi)/, 6, "schneidenKohlDick"],
  ].map(([name, food, speed, task]) =>
    row(
      `${name} in Scheiben schneiden`,
      [food, slice],
      disc,
      [speed],
      null,
      null,
      {
        task,
        scope: "bis 1000 g",
        hint: "Wendeschneidscheibe, Seite 1 dick oder Seite 3 dünn. Nur mit dem Stopfer nachschieben.",
        page: 59,
      },
    ),
  ),
];

// Schritte, die ausdrücklich woanders stattfinden, bekommen keinen Vorschlag.
const elsewhere = /backofen|\bofen\b|auf dem herd|pfanne|kühlschrank|\bgrill/;

export function suggest(step) {
  // Satzweise suchen: „Zwiebeln schälen. Nudeln kochen.“ handelt nicht vom
  // Kochen der Zwiebeln.
  const sentences = [step.title, ...step.text.split(/[.!?;\n]+/)].map((part) =>
    part.toLowerCase(),
  );
  const found = suggestions.filter((item) =>
    sentences.some(
      (part) =>
        !elsewhere.test(part) && item.words.every((word) => word.test(part)),
    ),
  );
  return found.slice(0, 3);
}

const range = (values, unit, divisor = 1) =>
  values.map((value) => value / divisor).join(" bis ") + " " + unit;
export function suggestionText({ device, ranges }) {
  const { speed, temperature, seconds } = ranges;
  return [
    device.tool,
    speed && "Stufe " + speed.join(" bis "),
    temperature && range(temperature, "°C"),
    seconds &&
      (seconds[0] < 60
        ? range(seconds, "Sekunden")
        : range(seconds, "Minuten", 60)),
  ]
    .filter(Boolean)
    .join(", ");
}
