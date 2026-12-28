// Gar-Assistent: aus Fleisch, Dicke und Garstufe werden Temperatur und Dauer
// fürs Sous-vide-Bad. Es kommen nur Werte vor, die in niedrigtemperatur.js mit
// Quelle stehen. Wo keine Zeit nach Dicke belegt ist, sagt er das.
import { emptyIngredient, emptyRecipe, emptyStep } from "./modell.js";
import {
  groups,
  holdTables,
  limits,
  safety,
  sources,
  thicknesses,
} from "./niedrigtemperatur.js";

const [beef, poultry] = holdTables;
const doneness = (name, bath, table, sources, note = "") => ({
  name,
  bath,
  table,
  sources,
  note,
});

export const meats = [
  {
    id: "rind",
    name: "Rind",
    kind: "meat",
    group: "Rind",
    example: "Rindersteak",
    levels: [
      doneness("Blutig", 55, beef, ["gourmand", "baldwin"]),
      doneness(
        "Rosa",
        58,
        beef,
        ["gourmand", "baldwin", "bosch"],
        "Bosch nennt 58 °C noch blutig, französische Seiten nennen es schon rosa bis durch.",
      ),
      doneness("Rosa und fester", 61, beef, ["csv", "baldwin"]),
      doneness("Durch", 64, beef, ["csv", "baldwin"]),
    ],
  },
  {
    id: "schwein",
    name: "Schwein",
    kind: "meat",
    group: "Schwein",
    example: "Schweinekotelett",
    levels: [
      doneness(
        "Saftig, leicht rosa",
        61,
        beef,
        ["baldwin"],
        "Die Quelle verweist beim Kotelett auf dieselbe Zeittabelle wie beim Rind.",
      ),
      doneness(
        "Durch",
        64,
        beef,
        ["csv", "baldwin"],
        "Die Quelle verweist beim Kotelett auf dieselbe Zeittabelle wie beim Rind.",
      ),
    ],
  },
  {
    id: "brust",
    name: "Geflügelbrust",
    kind: "poultry",
    group: "Geflügel",
    example: "Hähnchenbrust",
    levels: [
      doneness("Saftig", 66, poultry, ["baldwin"]),
      doneness(
        "Fest",
        69,
        poultry,
        ["csv", "baldwin"],
        "Die Zeit gilt für 66 °C. Bei 69 °C sterben Keime schneller, sie reicht also auch hier.",
      ),
    ],
  },
  {
    id: "keule",
    name: "Geflügelkeule",
    kind: "poultry",
    group: "Geflügel",
    example: "Hähnchenkeule",
    levels: [
      doneness(
        "Zart",
        74,
        poultry,
        ["csv", "baldwin"],
        "Die Zeit gilt für 66 °C und reicht bei 74 °C erst recht für die Sicherheit. Zart wird die Keule nach der Quelle in 1 bis 4 Stunden.",
      ),
    ],
  },
  // Für diese drei ist keine Zeit nach Dicke belegt.
  { id: "kalb", name: "Kalb und Lamm", kind: "meat", group: "Kalb und Lamm" },
  { id: "fisch", name: "Fisch", kind: "fish", group: "Fisch" },
  { id: "zaeh", name: "Zähes Schmorstück", kind: "meat", group: null },
];

// Was ohne Zeit nach Dicke bleibt: Einzelwerte der Quellen.
export const plainValues = (meat) =>
  groups.find(({ name }) => name === meat.group)?.rows ?? [];

export function advise(meat, millimetres, level) {
  const column = thicknesses.indexOf(millimetres);
  const { bath, table } = level;
  // Passende Zeile: die höchste Temperatur, die nicht über dem Bad liegt.
  const row = table.rows.filter(([degrees]) => degrees <= bath).at(-1);
  if (column === -1 || !row) return null;
  const least = row[1][column];
  // Bei der Keule zählt außer der Sicherheit die Zeit zum Zartwerden.
  const minutes = meat.id === "keule" ? Math.max(least, 60) : least;
  return {
    bath,
    minutes,
    level: safety(meat.kind, [bath]),
    // Für empfindliche Menschen muss der Kern 72 °C erreichen können.
    sensitive: bath >= limits.safeCore,
  };
}

export function adviceRecipe(meat, millimetres, level) {
  const { bath, minutes } = advise(meat, millimetres, level);
  const thick = `${millimetres / 10} cm`;
  const step = (parts) => ({ ...emptyStep(), ...parts });
  return {
    ...emptyRecipe(),
    title: `${meat.example} sous-vide, ${level.name.toLowerCase()} (${bath} °C)`,
    servings: 1,
    cookMinutes: minutes,
    ingredients: [
      {
        ...emptyIngredient(),
        amount: "1",
        name: `${meat.example}, ${thick} dick`,
      },
      { ...emptyIngredient(), amount: "", name: "Salz und Pfeffer" },
      { ...emptyIngredient(), amount: "1 EL", name: "hitzebeständiges Öl" },
    ],
    steps: [
      step({
        title: "Sous-vide garen",
        text: `Das kalte Fleisch luftdicht in einen Sous-vide-Beutel schweißen. Mit etwa 2 Litern Wasser in den Topf geben, das Automatikprogramm „Sous-vide“ wählen und ${bath} °C einstellen. ${minutes} Minuten garen.`,
        why: `${bath} °C bestimmen, wie fest das Fleisch wird. Die Zeit richtet sich nach der dicksten Stelle (${thick}) und gilt ab dem Einlegen aus dem Kühlschrank.`,
        sign: `Von außen siehst du es nicht. Öffne den Beutel und miss an der dicksten Stelle: etwa ${bath} °C.`,
      }),
      step({
        title: "Kurz anbraten",
        text: "Aus dem Beutel nehmen, trocken tupfen und in sehr heißem Öl je Seite kurz bräunen. Sofort essen.",
        why: "Im Wasserbad entsteht keine Kruste. Röstaromen brauchen etwa 150 °C an der Oberfläche.",
        sign: "Beide Seiten sind braun.",
      }),
    ],
    notes: [
      level.note,
      bath < limits.safeCore &&
        `${bath} °C liegen unter 72 °C im Kern für 2 Minuten, die das Bundesinstitut für Risikobewertung nennt. Nichts für Schwangere, kleine Kinder, Ältere und Menschen mit schwacher Abwehr.`,
      "Nicht aufheben und nicht wieder erwärmen (Bosch-Handbuch).",
    ]
      .filter(Boolean)
      .join("\n"),
    source: level.sources.map((key) => sources[key].name).join("; "),
  };
}
