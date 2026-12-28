// Nachschlagewerte für Gele, Schäume und Perlen, jeder mit Quelle.
// Ausgewählte Einzelwerte, abgerufen am 28.12.2026, Anleitungen in eigenen
// Worten. Nicht im Cookit erprobt; das Bosch-Handbuch kennt nur Sahne und
// Eischnee, für alles andere gibt es deshalb keine Geräteeinstellung.
import { emptyIngredient, emptyRecipe, emptyStep } from "./modell.js";

export const sources = {
  conso: {
    name: "consoglobe.com, Agar-Agar",
    country: "Frankreich",
    link: "https://www.consoglobe.com/agar-agar-origine-dosage-utilisation-cg?amp",
  },
  inbp: {
    name: "INBP, Bäckerei- und Konditoreischule Rouen, Geliermittel (2019)",
    country: "Frankreich",
    link: "https://www.inbp.com/wp-content/uploads/2020/03/2019-01-encart-technique-inbp-patisserie-gelifiants-epaississants.pdf",
  },
  versailles: {
    name: "Académie de Versailles, Hotelfachschule, Geliermittel",
    country: "Frankreich",
    link: "https://www.hotellerie-restauration.ac-versailles.fr/IMG/pdf/15-_fiche_d_analyse_technique_les_ge_lifiants.pdf",
  },
  bloc: {
    name: "bloc-notes-culinaire.com, Schäume",
    country: "Frankreich",
    link: "https://www.bloc-notes-culinaire.com/2017/02/ecume-air.html",
  },
  papilles: {
    name: "École des Papilles, Schäume aus dem Siphon",
    country: "Frankreich",
    link: "https://www.ecole-des-papilles.fr/wp-content/uploads/2015/04/344-346-chantilly-ecumes-et-mousses-legeres-qin.pdf",
  },
  rennes: {
    name: "Universität Rennes 1, Baukasten Molekularküche (2011)",
    country: "Frankreich",
    link: "https://www.chimieetsociete.org/images/stories/alire/CetS-kit-cuisine-moleculaire-Rennes.pdf",
  },
  atelier: {
    name: "L’atelier des Chefs, Sphärifizieren",
    country: "Frankreich",
    link: "https://www.atelierdeschefs.fr/recettes/6062/la-spherification-basique-et-inversee/",
  },
  sosa: {
    name: "Sosa, Hersteller von Texturgebern",
    country: "Spanien",
    link: "https://www.sosa.cat/en/spherification/",
  },
  cambridge: {
    name: "Universität Cambridge, Balsamico-Perlen",
    country: "England",
    link: "https://www.engbio.cam.ac.uk/system/files/documents/BalsamicVinegarPearls.pdf",
  },
  bosch: {
    name: "Bosch-Handbuch 8001382968, S. 35, 57 und 58",
    country: "Bosch",
    link: null,
  },
  dgccrf: {
    name: "Französische Verbraucherschutzbehörde DGCCRF, Siphons (2018)",
    country: "Amtlich",
    link: "https://www.economie.gouv.fr/dgccrf/siphons-culinaires",
  },
  bfr: {
    name: "Bundesinstitut für Risikobewertung, Geleeprodukte (2002)",
    country: "Amtlich",
    link: "https://www.bfr.bund.de/cm/343/erstickungsgefahren_beim_konsum_von_geleeprodukten.pdf",
  },
  anses: {
    name: "ANSES, Merkblatt Salmonellen",
    country: "Amtlich",
    link: "https://www.anses.fr/system/files/BIORISK2016SA0080Fi.pdf",
  },
};

// dose: Gramm je Liter Flüssigkeit, eine Zahl oder [von, bis].
const dose = (name, grams, source) => ({
  name,
  grams: [grams].flat(),
  source,
});
// Ein Bad hat eine feste Menge, egal wie viel Flüssigkeit verarbeitet wird.
const bath = (water, name, grams, source) => ({ water, name, grams, source });

export const groups = [
  {
    name: "Gele",
    techniques: [
      {
        id: "agar",
        name: "Gelee mit Agar-Agar",
        about:
          "Pflanzlich. Bleibt auch lauwarm fest und schmilzt erst bei etwa 80 °C.",
        aboutSource: "inbp",
        example: "Fruchtsaft oder Brühe",
        variants: [
          { name: "Weich", doses: [dose("Agar-Agar", 2, "conso")] },
          { name: "Fest", doses: [dose("Agar-Agar", 4, "conso")] },
          {
            name: "Schnittfest",
            doses: [dose("Agar-Agar", [6, 8], "conso")],
          },
        ],
        steps: [
          "Agar-Agar in die kalte Flüssigkeit rühren.",
          "Unter Rühren aufkochen und 1 bis 2 Minuten kochen lassen, sonst löst es sich nicht.",
          "In Formen gießen und abkühlen lassen. Ab etwa 36 °C wird es fest.",
        ],
        stepSource: "inbp",
        hints: [
          "Viel Säure schwächt das Gelee.",
          "Nicht einfrieren, es verliert sonst Wasser.",
        ],
        hintSource: "versailles",
        cookit:
          "Rühren und Aufkochen kann der Cookit übernehmen. Eine Einstellung dafür nennt das Handbuch nicht.",
      },
      {
        id: "gelatine",
        name: "Gelee mit Gelatine",
        about: "Zart und schmelzend. Gelatine ist tierisch.",
        example: "Fruchtsaft",
        variants: [
          {
            name: "Zart",
            doses: [dose("Gelatine", [10, 12], "versailles")],
          },
          { name: "Fest", doses: [dose("Gelatine", 22, "versailles")] },
        ],
        steps: [
          "Blattgelatine mindestens 10 Minuten in kaltem Wasser einweichen und ausdrücken. Ein Blatt wiegt etwa 2 bis 2,5 g.",
          "In der warmen Flüssigkeit bei etwa 50 °C auflösen, nicht kochen.",
          "Im Kühlschrank fest werden lassen, am besten über Nacht.",
        ],
        stepSource: "versailles",
        hints: [
          "Ananas, Kiwi, Papaya und Feige vorher aufkochen. Roh verhindern sie das Festwerden.",
        ],
        hintSource: "inbp",
        cookit:
          "Der Cookit kann die Flüssigkeit auf 50 °C erwärmen. Eine Einstellung mit Gelatine nennt das Handbuch nicht.",
      },
    ],
  },
  {
    name: "Schäume",
    techniques: [
      {
        id: "lecithin",
        name: "Luftiger Schaum mit Lecithin",
        about:
          "Sehr leichter Schaum aus Saft oder Brühe, kalt oder lauwarm. Hitze schwächt ihn.",
        aboutSource: "bloc",
        example: "Saft oder Brühe",
        variants: [
          {
            name: "Schaum",
            doses: [dose("Sojalecithin-Pulver", [5, 7], "bloc")],
          },
        ],
        steps: [
          "Lecithin mit dem Stabmixer untermixen, ohne Luft einzuziehen.",
          "In einem breiten Gefäß direkt an der Oberfläche weitermixen, bis Schaum entsteht.",
          "1 Minute stehen lassen, dann den Schaum abheben und sofort servieren.",
        ],
        stepSource: "bloc",
        hints: ["Lecithin ist oft aus Soja. Achte auf Allergien."],
        cookit:
          "Besser mit dem Stabmixer: Er zieht an der Oberfläche Luft ein, das Messer im Cookit sitzt am Boden.",
      },
      {
        id: "espuma",
        name: "Espuma aus dem Siphon",
        about: "Dichter, kalter Schaum. Du brauchst einen Sahnesiphon.",
        example: "Fruchtpüree, fein gesiebt",
        variants: [
          { name: "Locker", doses: [dose("Gelatine", [4, 8], "versailles")] },
          {
            name: "Standfest",
            doses: [dose("Gelatine", [8, 12], "papilles")],
          },
        ],
        steps: [
          "Gelatine einweichen, ausdrücken und in einem Teil der Masse warm auflösen. Den Rest unterrühren.",
          "Fein sieben und höchstens zwei Drittel des Siphons füllen.",
          "Verschließen und nur so viele Kapseln nehmen, wie in der Anleitung deines Siphons stehen.",
          "Mindestens 2 Stunden kalt stellen, kräftig schütteln und über Kopf ausgeben.",
        ],
        stepSource: "papilles",
        hints: [
          "Nimm einen Siphon mit Metallkopf. Alte Geräte mit Kunststoffkopf von vor 2013 können beim Druck bersten.",
        ],
        hintSource: "dgccrf",
        cookit:
          "Pürieren und Erwärmen geht im Cookit. Den Siphon nie mit heißer Masse füllen, wenn seine Anleitung das nicht erlaubt.",
      },
      {
        id: "sahne",
        name: "Sahne und Eischnee",
        about: "Schaum ganz ohne Zusätze, mit den Werten von Bosch.",
        device: [
          "Sahne: Zwillings-Rührbesen, Stufe 4, 1 bis 7 Minuten, 200 bis 800 ml",
          "Eischnee: Zwillings-Rührbesen, Stufe 5, 5 bis 12 Minuten, 3 bis 12 Eiweiß",
        ],
        steps: [
          "Sahne vorher mindestens 12 Stunden kühlen. Den Topf auch kalt verwenden.",
          "Für Eischnee müssen Topf und Rührbesen fettfrei sein. Es darf kein Eigelb dabei sein.",
          "Durch den Deckel zusehen und rechtzeitig stoppen.",
        ],
        stepSource: "bosch",
        hints: [
          "Rohes Ei ist nichts für Schwangere, kleine Kinder, Ältere und Menschen mit schwacher Abwehr. Sonst sofort essen oder kalt stellen und innerhalb von 24 Stunden.",
        ],
        hintSource: "anses",
      },
    ],
  },
  {
    name: "Perlen",
    techniques: [
      {
        id: "oelperlen",
        name: "Perlen in kaltem Öl",
        about: "Der leichteste Einstieg. Die Perlen sind durch und durch fest.",
        example: "Balsamico oder Sirup",
        variants: [
          { name: "Perlen", doses: [dose("Agar-Agar", 15, "cambridge")] },
        ],
        steps: [
          "Ein hohes Glas mit neutralem Öl mindestens 30 Minuten ins Gefrierfach stellen.",
          "Agar-Agar in die Flüssigkeit rühren und unter Rühren aufkochen.",
          "Auf 50 bis 55 °C abkühlen lassen und mit einer Spritze ins kalte Öl tropfen.",
          "Nach ein paar Minuten absieben und mit Wasser abspülen. Das Öl kannst du weiter verwenden.",
        ],
        stepSource: "cambridge",
        hints: [],
        cookit:
          "Rühren und Aufkochen kann der Cookit übernehmen. Eine Einstellung dafür nennt das Handbuch nicht.",
      },
      {
        id: "direkt",
        name: "Flüssiger Kern: direkt",
        about:
          "Kleine Perlen mit dünner Haut, zum Beispiel aus Saft. Sie werden mit der Zeit fest, also gleich servieren.",
        aboutSource: "rennes",
        example: "Saft oder Sirup, wenig sauer",
        variants: [
          {
            name: "Dünne Haut",
            doses: [dose("Natriumalginat", 5, "rennes")],
            bath: bath(400, "Calciumlactat", 2, "rennes"),
          },
          {
            name: "Kräftige Haut",
            doses: [dose("Natriumalginat", 10, "atelier")],
            bath: bath(400, "Calciumlactat", 12, "atelier"),
          },
        ],
        steps: [
          "Alginat mit einem Teil der Flüssigkeit glatt mixen, dann den Rest dazugeben.",
          "Stehen lassen, bis keine Bläschen mehr da sind. Das dauert 15 Minuten bis 12 Stunden.",
          "Calciumlactat im Wasser für das Bad auflösen.",
          "Die Flüssigkeit ins Bad tropfen, kurz fest werden lassen, absieben und in klarem Wasser abspülen.",
        ],
        stepSource: "atelier",
        hints: [
          "Sehr saure Flüssigkeiten unter pH 4 gelingen so nicht. Nimm dafür die Perlen in kaltem Öl.",
        ],
        hintSource: "sosa",
        cookit: "Das ist Handarbeit, der Cookit hilft nur beim Mixen.",
      },
      {
        id: "umgekehrt",
        name: "Flüssiger Kern: umgekehrt",
        about:
          "Größere Kugeln, die innen flüssig bleiben. Hier kommt das Calcium in die Flüssigkeit und das Alginat ins Bad.",
        aboutSource: "rennes",
        example: "Brühe, Saft oder Joghurt",
        variants: [
          {
            name: "Kugeln",
            doses: [
              dose("Calciumlactat", 30, "atelier"),
              dose("Xanthan", 5, "atelier"),
            ],
            bath: bath(500, "Natriumalginat", 2.5, "sosa"),
          },
        ],
        steps: [
          "Alginat ins Wasser für das Bad mixen und stehen lassen, bis keine Bläschen mehr da sind, am besten über Nacht. Nimm calciumarmes Wasser.",
          "Calciumlactat und Xanthan in die Flüssigkeit mixen und 2 Stunden ruhen lassen.",
          "Mit einem Löffel vorsichtig ins Bad gleiten lassen. Die Kugeln dürfen sich nicht berühren.",
          "Nach 1 bis 5 Minuten herausheben und in klarem Wasser abspülen.",
        ],
        stepSource: "atelier",
        hints: [
          "Die Quellen nennen für das Bad sehr unterschiedliche Mengen, 4 bis 20 g je Liter. Probiere erst eine Kugel.",
        ],
        cookit: "Das ist Handarbeit, der Cookit hilft nur beim Mixen.",
      },
    ],
  },
];

const format = (value) =>
  value.toLocaleString("de-DE", {
    maximumFractionDigits: value < 1 ? 2 : 1,
    useGrouping: false,
  });
export const amountFor = ({ grams }, ml) =>
  [...new Set(grams.map((value) => format((value * ml) / 1000)))].join(
    " bis ",
  ) + " g";

export function readMl(value) {
  const ml = Number(String(value).trim().replace(",", "."));
  return Number.isFinite(ml) && ml >= 10 && ml <= 3000 ? ml : null;
}

// Legt ein normales, bearbeitbares Rezept an. Ohne Geräteeinstellung, weil
// es dafür keinen Handbuchwert gibt.
export function toRecipe(technique, variant, ml) {
  const add = (amount, name, group = "") => ({
    ...emptyIngredient(group),
    amount,
    name,
  });
  const used = [
    ...variant.doses.map((item) => item.source),
    variant.bath?.source,
    technique.stepSource,
  ].filter(Boolean);
  return {
    ...emptyRecipe(),
    title:
      technique.variants.length > 1
        ? `${technique.name} (${variant.name[0].toLowerCase() + variant.name.slice(1)})`
        : technique.name,
    category: "Sonstiges",
    servings: null,
    ingredients: [
      add(`${format(ml)} ml`, technique.example),
      ...variant.doses.map((item) => add(amountFor(item, ml), item.name)),
      ...(variant.bath
        ? [
            add(`${variant.bath.water} ml`, "Wasser", "Bad"),
            add(`${format(variant.bath.grams)} g`, variant.bath.name, "Bad"),
          ]
        : []),
    ],
    steps: technique.steps.map((text) => ({ ...emptyStep(), text })),
    notes: [...technique.hints, technique.cookit].filter(Boolean).join("\n"),
    source: [...new Set(used)].map((key) => sources[key].name).join("; "),
  };
}
