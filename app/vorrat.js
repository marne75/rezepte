// „Was kann ich kochen?“: vergleicht vorhandene Zutaten mit den Rezepten.
// Reine Funktionen. Der Vergleich ist bewusst einfach; die Oberfläche zeigt
// deshalb immer, was als fehlend gilt.
import { fold } from "./modell.js";

// „Zwiebeln“ und „Zwiebel“, „Äpfel“ und „Apfel“ auf eine Form bringen.
const word = (value) => {
  const plain = value.replace(/([aou])e/g, "$1").replace(/zehen?$/, "");
  if (plain === "eier") return "ei";
  return plain.length > 4 || /^(?:kase|hefe)$/.test(plain)
    ? plain.replace(/(?:en|er|e|n)$/, "")
    : plain;
};
const words = (value) =>
  fold(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(word)
    .filter(Boolean);

// Enden wie eine andere Zutat, sind aber etwas anderes.
const different = new Set(
  (
    "Buttermilch Kokosmilch Mandelmilch Hafermilch Sojamilch Kondensmilch " +
    "Erdnussbutter Süßkartoffel Muskatnuss Kokosnuss Granatapfel Vanillezucker " +
    "Puderzucker Paniermehl Mandelmehl Schwein Mineralwasser Rosenkohl " +
    "Blumenkohl Rotkohl Frühlingszwiebel Räucherlachs Frischkäse " +
    "Knoblauch Schnittlauch"
  )
    .split(" ")
    .map((name) => words(name)[0]),
);
const same = (wanted, given) =>
  wanted === given ||
  ((given.length >= 4 || /^(?:kas|hef)$/.test(given)) &&
    wanted.endsWith(given) &&
    !different.has(wanted));

// Was als immer vorhanden gilt.
export const basics = "Salz, Pfeffer, Zucker, Öl und Wasser";
const basic =
  /^(?:meer|speise)?salz$|^pfeff$|^zuck$|^(?:leitungs)?wass(?:er)?$|^(?:oliven|raps|sonnenblumen|pflanzen|brat|speise)?ol$/;

// „Butter oder Margarine“ sind zwei Möglichkeiten, „Salz und Pfeffer“ zwei
// Zutaten. Zusätze wie „, gehackt“ oder „zum Braten“ zählen nicht.
const core = (name) =>
  name
    .replace(/\([^)]*\)/g, " ")
    .split(/,|\s(?:für|zum|zur|nach|aus|in|mit)\s/i)[0]
    .trim();
const options = (name) =>
  core(name)
    .split(/\soder\s|\//i)
    .map((option) => option.split(/\s(?:und|&)\s/i).map(words))
    .filter((parts) => parts.some((part) => part.length));
const isOptional = (item) =>
  /optional|nach belieben|wer mag/i.test(`${item.amount} ${item.name}`);

export const splitPantry = (value) =>
  value
    .split(/,(?!\d)|[;\n]/)
    .map((item) => item.trim().slice(0, 60))
    .filter(Boolean);

// Liefert Rezepte, für die mindestens eine Zutat da ist, die mit den
// wenigsten fehlenden Zutaten zuerst.
export function cookable(recipes, pantry) {
  const given = pantry.map(words).filter((entry) => entry.length);
  const isGiven = (part) =>
    given.some((entry) =>
      entry.every((piece) => part.some((wanted) => same(wanted, piece))),
    );
  const isBasic = (part) => part.some((piece) => basic.test(piece));
  return recipes
    .map((recipe) => {
      const missing = [];
      let used = 0;
      for (const item of recipe.ingredients) {
        const choices = options(item.name);
        if (!choices.length) continue;
        if (choices.some((parts) => parts.some(isGiven))) used++;
        const covered = choices.some((parts) =>
          parts.every((part) => isGiven(part) || isBasic(part)),
        );
        if (!covered && !isOptional(item)) missing.push(item);
      }
      return { recipe, used, missing };
    })
    .filter(({ used }) => used > 0)
    .sort(
      (a, b) =>
        a.missing.length - b.missing.length ||
        b.used - a.used ||
        a.recipe.title.localeCompare(b.recipe.title, "de"),
    );
}

// Häufige Zutaten der Sammlung zum Antippen.
export function commonIngredients(recipes, limit = 14) {
  const seen = new Map();
  for (const recipe of recipes) {
    const own = new Set();
    for (const item of recipe.ingredients) {
      const [parts] = options(item.name);
      if (!parts || parts.length > 1 || basic.test(parts[0].at(-1))) continue;
      const key = parts[0].join(" ");
      if (own.has(key)) continue;
      own.add(key);
      const entry = seen.get(key) ?? { name: core(item.name), count: 0 };
      entry.count++;
      seen.set(key, entry);
    }
  }
  return [...seen.values()]
    .filter(({ name }) => name.length <= 30)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "de"))
    .slice(0, limit)
    .map(({ name }) => name);
}

// Steht diese Zutat im eingetragenen Vorrat?
export const inPantry = (name, pantry) =>
  cookable([{ title: "", ingredients: [{ amount: "", name }] }], pantry).some(
    ({ missing }) => !missing.length,
  );

// Für den Vergleich mit Schritttexten. Hauptwörter sind groß geschrieben:
// So passt „Butter“ zu „weiche Butter“, „weich“ aber nicht.
const nouns = (value) => {
  const all = value.split(/[^\p{L}]+/u).filter(Boolean);
  const capital = all.filter((piece) => /^\p{Lu}/u.test(piece));
  return (capital.length ? capital : all).flatMap(words);
};
export const textStems = (text) => [...new Set(nouns(text))];
export const ingredientStems = (name) =>
  core(name)
    .split(/\soder\s|\sund\s|\/|&/i)
    .flatMap(nouns);
export const isSame = same;

export const ingredientKey = (name) => words(core(name)).join(" ");
