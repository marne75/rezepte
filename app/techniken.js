// Emulgieren, Fermentieren, Schmoren: Anleitung, Begründung und Quelle.
// „bosch“ sagt je Technik, was das Handbuch belegt und was nicht.
import { emptyIngredient, emptyRecipe, emptyStep } from "./modell.js";
import { evidence } from "./belege.js";
import { suggestions } from "./vorschlaege.js";

const handbook = (subject) =>
  suggestions.find((item) => item.subject === subject).device;
const step = (
  text,
  { title = "", why = "", sign = "", device = null } = {},
) => ({
  title,
  text,
  why,
  sign,
  device,
});

export const saltFor = (grams) => Math.round(grams * 0.02 * 10) / 10;
export function readGrams(value) {
  const grams = Number(String(value).trim().replace(",", "."));
  return Number.isFinite(grams) && grams >= 100 && grams <= 10000
    ? grams
    : null;
}

export const techniques = [
  {
    id: "mayonnaise",
    group: "Emulsionen",
    name: "Mayonnaise",
    about:
      "Öl und Wasser mischen sich nicht. Eigelb hält winzige Öltröpfchen im Wasser fest, dann bleibt die Masse stabil.",
    bosch: {
      full: true,
      text: "Zwillings-Rührbesen, Stufe 7, 6 bis 15 Minuten, 2 bis 6 Eigelb. Am besten 2 Eigelb auf 500 ml Öl.",
    },
    ingredients: [
      ["2", "Eigelb"],
      ["500 ml", "neutrales Öl"],
      ["etwas", "Zitronensaft oder Essig"],
      ["25 g", "Senf"],
      ["", "Salz"],
    ],
    steps: [
      step("Eigelb, Senf, Zitronensaft und Salz in den Topf geben.", {
        title: "Vorbereiten",
        why: "Das Eigelb bringt Wasser und Eiweiß mit. Beides braucht die Emulsion, bevor Öl dazukommt.",
      }),
      step(
        "Mayonnaise rühren und das Öl dabei langsam durch die Deckelöffnung gießen, am Anfang nur tropfenweise.",
        {
          title: "Emulgieren",
          why: "Kommt zu viel Öl auf einmal, fehlt das Wasser für die Tröpfchen, und die Masse trennt sich.",
          sign: "Die Masse wird immer dicker, und oben schwimmt kein Öl.",
          device: "Mayonnaise rühren",
        },
      ),
    ],
    hints: [
      "Trennt sie sich, hilft ein Esslöffel kaltes Wasser.",
      "Rohes Ei ist nichts für Schwangere, kleine Kinder, Ältere und Menschen mit schwacher Abwehr. Kalt stellen und innerhalb von 24 Stunden essen.",
    ],
    sources: ["handbook", "inrae", "allodoc", "emulsions", "anses"],
    category: "Soße & Dip",
  },
  {
    id: "vinaigrette",
    group: "Emulsionen",
    name: "Vinaigrette",
    about:
      "Eine Emulsion auf Zeit: Ohne Eigelb trennen sich Öl und Essig wieder. Senf bremst das.",
    bosch: { full: false, text: "Das Handbuch nennt dafür keine Einstellung." },
    ingredients: [
      ["30 ml", "Essig"],
      ["100 ml", "Öl"],
      ["4 g", "Senf"],
      ["", "Salz und Pfeffer"],
    ],
    steps: [
      step("Essig, Senf, Salz und Pfeffer verrühren.", {
        why: "Salz löst sich im Essig, nicht im Öl.",
      }),
      step("Das Öl nach und nach unterschlagen, gleich servieren.", {
        why: "Kleine Tröpfchen steigen langsamer auf. Je kräftiger du schlägst, desto länger hält es.",
        sign: "Die Soße ist trüb und gleichmäßig. Steht sie, schlage sie einfach noch einmal auf.",
      }),
    ],
    hints: [],
    sources: ["emulsions", "inrae"],
    category: "Soße & Dip",
  },
  {
    id: "gemuese",
    group: "Fermentieren",
    name: "Gemüse milchsauer einlegen",
    about:
      "Milchsäurebakterien vom Gemüse machen die Lake sauer, unter pH 4,6. Das macht haltbar und würzig, zum Beispiel als Sauerkraut.",
    bosch: {
      full: false,
      text: "Nur das Schneiden belegt Bosch: Kohl mit dem Zerkleinerungsaufsatz, Stufe 6. Fermentieren selbst kann der Cookit nicht: Es braucht 18 bis 22 °C und Tage, er heizt erst ab 37 °C und läuft höchstens knapp 12 Stunden.",
    },
    salt: true,
    steps: [
      step("Gemüse putzen und fein schneiden oder hobeln.", {
        title: "Schneiden",
        why: "Feine Stücke geben schneller Saft ab.",
      }),
      step(
        "Gemüse wiegen, mit 2 % Salz mischen und kräftig kneten, bis Saft austritt.",
        {
          title: "Salzen",
          why: "Salz zieht Saft heraus und bremst andere Keime. Wiege es ab, damit es stimmt.",
          sign: "Am Boden der Schüssel steht Saft.",
        },
      ),
      step(
        "Fest in ein sauberes Glas mit Gummiring drücken und beschweren. Fehlt Saft, mit Lake aus 20 g Salz auf 1 Liter Wasser auffüllen. Oben 3 cm Platz lassen.",
        {
          title: "Einfüllen",
          why: "Unter der Lake kommt keine Luft ans Gemüse. Ohne Luft wächst kein Schimmel.",
          sign: "Das Gemüse liegt mindestens 2 cm unter der Oberfläche.",
        },
      ),
      step(
        "Auf einem Teller bei 18 bis 22 °C stehen lassen. Gemischtes Gemüse etwa eine Woche, Sauerkraut mindestens zwei. Danach kühl stellen.",
        {
          title: "Reifen lassen",
          why: "In der Kälte arbeiten die Bakterien nur langsam. Der Teller fängt übergelaufene Lake auf.",
          sign: "Es steigen keine Bläschen mehr auf, und es schmeckt angenehm sauer.",
        },
      ),
    ],
    hints: [
      "Einen hellen Film (Kahmhefe) kannst du abschöpfen. Bei Schimmel oder fauligem Geruch wirf alles weg.",
      "Im Kühlschrank hält es sich mehrere Monate, solange es unter der Lake bleibt.",
    ],
    sources: ["ferment", "bzfe", "handbook"],
    category: "Beilage",
  },
  {
    id: "hefeteig",
    group: "Fermentieren",
    name: "Hefeteig gehen lassen",
    about:
      "Auch das ist Fermentieren: Hefe frisst Zucker und macht Gas, das den Teig lockert.",
    bosch: {
      full: true,
      text: "Automatikprogramm „Teig gehen lassen (max 1 kg)“, direkt nach dem Teigprogramm. Temperatur und Dauer gibt das Programm vor.",
    },
    ingredients: [
      ["350 g", "Mehl"],
      ["200 ml", "lauwarmes Wasser"],
      ["5 g", "Trockenhefe"],
      ["10 g", "Zucker"],
      ["10 g", "Margarine"],
      ["5 g", "Salz"],
    ],
    steps: [
      step(
        "Alle Zutaten in den Topf geben und mit dem Automatikprogramm „Teigprogramm 1: Feste Teige“ kneten.",
        {
          title: "Kneten",
          why: "Beim Kneten bildet das Mehl ein elastisches Netz, das später das Gas hält.",
          sign: "Der Teig ist glatt und dehnbar.",
        },
      ),
      step(
        "Den Teig im Cookit mit dem Automatikprogramm „Teig gehen lassen (max 1 kg)“ gehen lassen.",
        {
          title: "Gehen lassen",
          why: "Hefe arbeitet am besten bei etwa 32 °C. Ab 45 °C stirbt sie ab.",
          sign: "Der Teig ist etwa doppelt so groß.",
        },
      ),
    ],
    hints: [
      "Nach dem Formen noch einmal mindestens 20 Minuten zugedeckt gehen lassen.",
    ],
    sources: ["handbook", "yeast", "dough", "raising"],
    category: "Brot",
  },
  {
    id: "schmoren",
    group: "Schmoren",
    name: "Zähes Fleisch zart schmoren",
    about:
      "Günstige Stücke wie Schulter oder Wade werden durch Zeit zart, nicht durch Hitze. Das Bindegewebe wird zu Gelatine und bindet die Soße.",
    bosch: {
      full: false,
      text: "Belegt ist nur das Anbraten: 200 °C ohne Werkzeug, höchstens 1 kg rotes Fleisch, Deckel offen. Für das Schmoren verweist Bosch auf die geführten Rezepte im Gerät. Temperatur und Dauer unten sind nicht von Bosch belegt.",
    },
    ingredients: [
      ["1 kg", "Rinderschulter in großen Würfeln"],
      ["100 g", "Zwiebeln, Möhren und Sellerie"],
      ["500 ml", "Brühe oder Wein"],
      ["2 EL", "hitzebeständiges Öl"],
    ],
    steps: [
      step(
        "Fleisch trocken tupfen und in zwei Portionen bei 200 °C kräftig anbraten, Deckel offen. Heißes Öl nie allein lassen.",
        {
          title: "Anbraten",
          why: "Röstaromen entstehen erst bei etwa 150 °C an der Oberfläche. Feuchtes oder zu viel Fleisch kocht stattdessen.",
          sign: "Es zischt, und die Unterseite ist braun.",
        },
      ),
      step("Gemüse mitrösten und mit Brühe oder Wein ablöschen.", {
        title: "Ablöschen",
        why: "Die Flüssigkeit löst den braunen Ansatz vom Boden. Darin steckt viel Geschmack.",
      }),
      step(
        "Zugedeckt knapp unter dem Siedepunkt bei 85 bis 90 °C 2 bis 3 Stunden schmoren. Die Flüssigkeit soll das Fleisch etwa zur Hälfte bedecken.",
        {
          title: "Schmoren",
          why: "Ab etwa 80 °C im Kern wird Bindegewebe zu Gelatine. Mehr Hitze trocknet das Fleisch nur aus.",
          sign: "Die Gabel zieht das Fleisch leicht auseinander. Ist es noch fest, gib ihm mehr Zeit.",
        },
      ),
    ],
    hints: [
      "Schmeckt am nächsten Tag oft noch besser: schnell auf unter 7 °C abkühlen, später mindestens 2 Minuten auf 70 °C erhitzen.",
      "Lass das Fleisch in der Soße abkühlen, dann bleibt es saftig.",
    ],
    sources: ["braise", "braisePro", "boschAroma", "handbook", "bfrToxins"],
    category: "Hauptgericht",
  },
];
export const techniqueGroups = [
  ...new Set(techniques.map(({ group }) => group)),
];

// Legt ein bearbeitbares Rezept an. Eine Geräteeinstellung gibt es nur dort,
// wo das Handbuch eine nennt.
export function techniqueRecipe(technique, grams = 1000) {
  const add = ([amount, name]) => ({ ...emptyIngredient(), amount, name });
  return {
    ...emptyRecipe(),
    title: technique.name,
    category: technique.category,
    servings: null,
    ingredients: (technique.salt
      ? [
          [`${grams} g`, "Gemüse, geputzt gewogen"],
          [`${saltFor(grams).toLocaleString("de-DE")} g`, "Salz"],
        ]
      : technique.ingredients
    ).map(add),
    steps: technique.steps.map(({ device, ...rest }) => ({
      ...emptyStep(),
      ...rest,
      device: device && { ...handbook(device) },
    })),
    notes: technique.hints.join("\n"),
    source: technique.sources.map((key) => evidence[key].name).join("; "),
  };
}
