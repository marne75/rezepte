// Datenmodell der Rezeptsammlung. Reine Funktionen ohne Browserzugriff.
// Alles, was von außen kommt (Sicherung, Abgleich), läuft durch readRecipe.

export const categories = [
  "Hauptgericht",
  "Suppe",
  "Salat",
  "Beilage",
  "Kuchen & Gebäck",
  "Brot",
  "Dessert",
  "Frühstück",
  "Soße & Dip",
  "Getränk",
  "Sonstiges",
];

// Gerätegrenzen des Bosch Cookit MCC9555D.. nach Gebrauchsanleitung
// 8001382968, § 7.4 (Stufen), § 7.6 (Temperatur) und § 8.1 (Dauer). Gleicher
// Stand wie src/limits.ts; ein Test vergleicht beide.
export const tools = [
  { name: "Universalmesser", min: 1, max: 18 },
  { name: "3D-Rührer", min: 1, max: 6 },
  { name: "Zwillings-Rührbesen", min: 1, max: 7 },
  { name: "Zerkleinerungsaufsatz", min: 1, max: 9 },
  { name: "Ohne Werkzeug", min: null, max: null },
];
export const temperatureRange = { min: 37, max: 200 };
export const maxSeconds = 11 * 3600 + 59 * 60 + 59;

export const newId = () => crypto.randomUUID();

export function emptyRecipe(now = Date.now()) {
  return {
    schema: 1,
    id: newId(),
    title: "",
    description: "",
    category: "Hauptgericht",
    favorite: false,
    servings: 4,
    servingsUnit: "Portionen",
    prepMinutes: null,
    cookMinutes: null,
    source: "",
    notes: "",
    ingredients: [],
    steps: [],
    diary: [],
    variantOf: null,
    photoId: null,
    published: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

export const emptyIngredient = (group = "") => ({
  id: newId(),
  group,
  amount: "",
  name: "",
});
export const emptyStep = () => ({
  id: newId(),
  title: "",
  text: "",
  why: "",
  sign: "",
  device: null,
});
export const emptyDevice = () => ({
  tool: "Universalmesser",
  speed: null,
  temperatureC: null,
  seconds: null,
});

const text = (value, max) =>
  typeof value === "string" ? value.slice(0, max) : "";
const idPattern = /^[A-Za-z0-9-]{1,64}$/;
export const isId = (value) =>
  typeof value === "string" && idPattern.test(value);
const number = (value, min, max) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max
    ? value
    : null;
const list = (value, max) => (Array.isArray(value) ? value.slice(0, max) : []);

function readDevice(value) {
  if (!value || typeof value !== "object") return null;
  if (!tools.some((tool) => tool.name === value.tool)) return null;
  // Unzulässige Werte bleiben erhalten, damit die Prüfung sie anzeigen kann.
  return {
    tool: value.tool,
    speed: number(value.speed, 0, 999),
    temperatureC: number(value.temperatureC, 0, 999),
    seconds: number(value.seconds, 0, 999999),
  };
}

function readPublished(value) {
  if (!value || typeof value !== "object") return null;
  if (!/^[a-z0-9-]{1,80}$/.test(value.slug ?? "")) return null;
  return {
    slug: value.slug,
    at: number(value.at, 0, 1e15) ?? 0,
    withDevice: value.withDevice !== false,
    fingerprint: text(value.fingerprint, 64),
  };
}

// Tagebuch: nur für die eigene Sammlung, wird nie veröffentlicht.
const readDiary = (value) =>
  list(value, 500)
    .filter((item) => item && /^\d{4}-\d{2}-\d{2}$/.test(item.date ?? ""))
    .map((item) => ({
      id: isId(item.id) ? item.id : newId(),
      date: item.date,
      stars: Number.isInteger(item.stars) ? number(item.stars, 1, 5) : null,
      note: text(item.note, 2000),
    }));
// Neuestes zuerst, dazu der Schnitt der vergebenen Sterne.
export const sortedDiary = (recipe) =>
  (recipe.diary ?? [])
    .map((entry, index) => ({ entry, index }))
    .sort(
      (a, b) => b.entry.date.localeCompare(a.entry.date) || b.index - a.index,
    )
    .map(({ entry }) => entry);
export function averageStars(recipe) {
  const rated = (recipe.diary ?? []).filter((entry) => entry.stars !== null);
  if (!rated.length) return null;
  const sum = rated.reduce((total, entry) => total + entry.stars, 0);
  return Math.round((sum / rated.length) * 10) / 10;
}

export function readRecipe(value) {
  if (!value || typeof value !== "object" || !isId(value.id))
    throw Error("Das ist kein gültiges Rezept.");
  if (value.schema !== 1)
    throw Error("Dieses Rezept stammt aus einer neueren Version der App.");
  const id = (item) => (isId(item.id) ? item.id : newId());
  return {
    schema: 1,
    id: value.id,
    title: text(value.title, 200),
    description: text(value.description, 2000),
    category: categories.includes(value.category)
      ? value.category
      : "Sonstiges",
    favorite: value.favorite === true,
    servings: number(value.servings, 1, 999),
    servingsUnit: text(value.servingsUnit, 40) || "Portionen",
    prepMinutes: number(value.prepMinutes, 0, 9999),
    cookMinutes: number(value.cookMinutes, 0, 9999),
    source: text(value.source, 1000),
    notes: text(value.notes, 10000),
    ingredients: list(value.ingredients, 300)
      .filter((item) => item && typeof item === "object")
      .map((item) => ({
        id: id(item),
        group: text(item.group, 100),
        amount: text(item.amount, 60),
        name: text(item.name, 300),
      })),
    steps: list(value.steps, 200)
      .filter((item) => item && typeof item === "object")
      .map((item) => ({
        id: id(item),
        title: text(item.title, 200),
        text: text(item.text, 5000),
        // „Warum?“ und „Woran erkenne ich es?“, nur für die eigene Sammlung
        why: text(item.why, 1000),
        sign: text(item.sign, 1000),
        device: readDevice(item.device),
      })),
    diary: readDiary(value.diary),
    // Rezept, von dem diese Fassung eine Variante ist
    variantOf: isId(value.variantOf) ? value.variantOf : null,
    photoId: isId(value.photoId) ? value.photoId : null,
    published: readPublished(value.published),
    createdAt: number(value.createdAt, 0, 1e15) ?? 0,
    updatedAt: number(value.updatedAt, 0, 1e15) ?? 0,
    deletedAt: number(value.deletedAt, 0, 1e15),
  };
}

// Entfernt leere Zeilen und Randleerzeichen vor dem Speichern.
export function tidyRecipe(recipe) {
  const clean = (value) => value.trim();
  return {
    ...recipe,
    title: clean(recipe.title),
    description: clean(recipe.description),
    source: clean(recipe.source),
    notes: clean(recipe.notes),
    servingsUnit: clean(recipe.servingsUnit) || "Portionen",
    ingredients: recipe.ingredients
      .map((item) => ({
        ...item,
        group: clean(item.group),
        amount: clean(item.amount),
        name: clean(item.name),
      }))
      .filter((item) => item.name || item.amount),
    steps: recipe.steps
      .map((step) => ({
        ...step,
        title: clean(step.title),
        text: clean(step.text),
        why: clean(step.why ?? ""),
        sign: clean(step.sign ?? ""),
      }))
      .filter((step) => step.title || step.text || step.device),
  };
}

export function deviceIssues(device) {
  if (!device) return [];
  const issues = [];
  const tool = tools.find((item) => item.name === device.tool);
  if (tool.max === null) {
    if (device.speed !== null)
      issues.push("Ohne Werkzeug gibt es keine Stufe.");
  } else if (
    device.speed !== null &&
    (!Number.isInteger(device.speed) ||
      device.speed < tool.min ||
      device.speed > tool.max)
  )
    issues.push(
      `${tool.name} läuft nur auf Stufe ${tool.min} bis ${tool.max}.`,
    );
  if (
    device.temperatureC !== null &&
    (device.temperatureC < temperatureRange.min ||
      device.temperatureC > temperatureRange.max)
  )
    issues.push(
      `Der Cookit heizt von ${temperatureRange.min} bis ${temperatureRange.max} °C.`,
    );
  if (
    device.seconds !== null &&
    (device.seconds <= 0 || device.seconds > maxSeconds)
  )
    issues.push("Die Dauer muss zwischen 1 Sekunde und 12 Stunden liegen.");
  return issues;
}

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
export function formatSeconds(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = Math.round(seconds % 60);
  return [
    hours && plural(hours, "Stunde", "Stunden"),
    minutes && plural(minutes, "Minute", "Minuten"),
    rest && plural(rest, "Sekunde", "Sekunden"),
  ]
    .filter(Boolean)
    .join(" ");
}
export function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} Std.`, (rest || !hours) && `${rest} Min.`]
    .filter(Boolean)
    .join(" ");
}

// Satz in genau der Form, die der Bosch-Converter beim Kuchentest vom
// 25.12.2026 unverändert übernommen hat.
export function deviceSentence(device) {
  const parts = [device.tool];
  if (device.speed !== null) parts.push(`Stufe ${device.speed}`);
  parts.push(
    device.temperatureC === null
      ? "ohne Temperatur"
      : `${device.temperatureC} °C`,
  );
  if (device.seconds !== null) parts.push(formatSeconds(device.seconds));
  return parts.join(", ") + ".";
}

// Teilt „200 g weiche Butter“ in Menge und Zutat.
const units =
  "kg|g|mg|Kilogramm|Kilo|Gramm|Milliliter|Liter|l|ml|cl|dl|EL\\.?|TL\\.?|El|Tl|Esslöffel|Teelöffel|Msp\\.?|Prisen?|Stück|Stk\\.?|Bund|Zehen?|Scheiben?|Dosen?|Gläser|Glas|Würfel|Knollen?|Pck\\.?|Päckchen|Packung(?:en)?|Becher|Tassen?|Zweige?|Stangen?|Blatt|Blätter|Handvoll|Tropfen|Spritzer|cm";
const numeral =
  "(?:\\d+(?:[.,]\\d+)?\\s*[½¼¾⅓⅔⅛]|\\d+\\s+\\d/\\d|\\d+/\\d+|\\d+(?:[.,]\\d+)?|[½¼¾⅓⅔⅛])";
const amountPattern = new RegExp(
  `^((?:ca\\.?\\s*|etwa\\s+)?${numeral}(?:\\s*(?:-|–|bis)\\s*${numeral})?(?:\\s*(?:${units})(?![\\p{L}]))?)\\s+(.+)$`,
  "u",
);
// Schreibweisen vereinheitlichen, damit die Einkaufsliste sie addieren kann.
const shortUnits = [
  [/(?:Kilogramm|Kilo)$/, "kg"],
  [/Gramm$/, "g"],
  [/Milliliter$/, "ml"],
  [/(?:EL\.|El)$/, "EL"],
  [/(?:TL\.|Tl)$/, "TL"],
];
const shortUnit = (amount) =>
  shortUnits.reduce(
    (value, [long, short]) => value.replace(long, short),
    amount,
  );
export function parseIngredient(line) {
  const clean = line
    .replace(/^\s*(?:[-*•–]\s+)?/, "")
    .replace(/\s+/g, " ")
    .trim();
  const match = clean.match(amountPattern);
  return match
    ? { amount: shortUnit(match[1].trim()), name: match[2].trim() }
    : { amount: "", name: clean };
}
// Eine Zeile, die mit Doppelpunkt endet, wird zur Überschrift der Gruppe.
export function parseIngredients(value) {
  let group = "";
  const result = [];
  for (const line of value.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const heading = line.trim().match(/^(.{1,100}):$/);
    if (heading) {
      group = heading[1].trim();
      continue;
    }
    result.push({ ...emptyIngredient(group), ...parseIngredient(line) });
  }
  return result;
}
// Schritte: nummerierte Zeilen beginnen einen neuen Schritt, sonst trennt
// eine Leerzeile. Ohne beides ist jede Zeile ein Schritt.
export function parseSteps(value) {
  const lines = value.replace(/\r/g, "").trim().split("\n");
  const numbered = /^\s*(?:Schritt\s+)?\d{1,2}[.):]\s+/i;
  let blocks;
  if (lines.some((line) => numbered.test(line))) {
    blocks = [];
    for (const line of lines) {
      if (numbered.test(line) || !blocks.length)
        blocks.push(line.replace(numbered, ""));
      else blocks[blocks.length - 1] += " " + line;
    }
  } else if (lines.some((line) => !line.trim()))
    blocks = lines.join("\n").split(/\n\s*\n/);
  else blocks = lines;
  return blocks
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((block) => ({ ...emptyStep(), text: block }));
}

export const fold = (value) =>
  value
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export const slugify = (value) =>
  fold(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "") || "rezept";

export function matches(recipe, query) {
  const haystack = fold(
    [
      recipe.title,
      recipe.description,
      recipe.category,
      ...recipe.ingredients.map((item) => item.name),
    ].join(" "),
  );
  return fold(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

export function safeLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

// Zutaten in Reihenfolge, nach Überschrift gebündelt.
export function groupIngredients(ingredients) {
  const groups = [];
  for (const item of ingredients) {
    const last = groups.at(-1);
    if (last && last.name === item.group) last.items.push(item);
    else groups.push({ name: item.group, items: [item] });
  }
  return groups;
}

export function publishIssues(recipe, withDevice) {
  const issues = [];
  if (!recipe.title) issues.push("Der Name fehlt.");
  if (!recipe.ingredients.length) issues.push("Es gibt noch keine Zutaten.");
  if (!recipe.steps.length)
    issues.push("Es gibt noch keine Zubereitungsschritte.");
  if (withDevice)
    recipe.steps.forEach((step, index) =>
      deviceIssues(step.device).forEach((issue) =>
        issues.push(`Schritt ${index + 1}: ${issue}`),
      ),
    );
  return issues;
}
