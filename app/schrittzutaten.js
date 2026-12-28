// Welche Zutaten braucht ein Schritt? Einfacher Wortvergleich mit dem Text.
// Er kann etwas übersehen, deshalb zeigt die Kochansicht immer auch die ganze
// Liste und nennt Zutaten, die in keinem Schritt vorkommen.
import { ingredientStems, isSame, textStems } from "./vorrat.js";

// „Zwiebelwürfel“ meint die Zwiebel, „Salatschüssel“ nicht den Salat.
const thing =
  /(?:schussel|topf|press|stampf|messer|reib|pfann|glas|form|loffel|papier|koch|muhl)/;
const egg = /^(?:eigelb|eiweis|eischnee|eiklar|eidott|eimass)/;

const meat =
  /^(?:rind|schwein|lamm|kalb|puten|hahnch|huhn|hack)|steak|schult|kotelett|gulasch|keul|brat(?:en)?$/;
// „Öl“ meint auch Olivenöl, „Fleisch“ auch die Rinderschulter.
const matches = (stem, word) =>
  isSame(stem, word) ||
  (word === "ol" && stem.endsWith("ol")) ||
  (word === "fleisch" && meat.test(stem)) ||
  (stem === "ei" && egg.test(word));

function namedIn(ingredients, words) {
  const stems = new Map(
    ingredients.map((item) => [item, ingredientStems(item.name)]),
  );
  const exact = (word) =>
    [...stems.values()].some((own) => own.some((stem) => matches(stem, word)));
  // Zusammensetzungen nur, wenn das Wort keine eigene Zutat ist: „Buttermilch“
  // ist keine Butter, „Orangensaft“ keine Orange.
  const compound = words.filter((word) => !exact(word));
  return ingredients.filter((item) =>
    stems
      .get(item)
      .some(
        (stem) =>
          words.some((word) => matches(stem, word)) ||
          (stem.length >= 4 &&
            compound.some(
              (word) =>
                word.startsWith(stem) && !thing.test(word.slice(stem.length)),
            )),
      ),
  );
}

const everything = /\balle[snr]?\s+(?:[\wäöüß]+\s+){0,2}zutaten/;
const rest = /\balles\b|\b(?:restlich|übrig)\w*\s+(?:[\wäöüß]+\s+){0,2}zutaten/;

// Je Schritt: [{ item, also }]. also sind die Nummern der anderen Schritte, die
// dieselbe Zutat nennen.
export function stepIngredients(recipe) {
  const { ingredients, steps } = recipe;
  const texts = steps.map((step) => `${step.title}. ${step.text}`);
  const groups = [
    ...new Set(ingredients.map(({ group }) => group).filter(Boolean)),
  ];
  const direct = texts.map((text) => {
    const words = textStems(text);
    const lower = text.toLowerCase();
    const here = groups.filter((group) => lower.includes(group.toLowerCase()));
    const found = namedIn(ingredients, words);
    // Zucker für Teig und Sirup: Nennt der Schritt eine Gruppe, gilt die.
    return found.filter((item) => {
      const twins = found.filter(
        (other) =>
          other !== item &&
          ingredientStems(other.name).join() ===
            ingredientStems(item.name).join(),
      );
      return (
        !twins.some(({ group }) => here.includes(group)) ||
        here.includes(item.group)
      );
    });
  });
  const mentioned = new Set(direct.flat());
  const seen = new Map();
  const result = texts.map((text, index) => {
    const lower = text.toLowerCase();
    const here = groups.filter((group) => lower.includes(group.toLowerCase()));
    const inGroup = (item) => !here.length || here.includes(item.group);
    const all = rest.test(lower)
      ? ingredients.filter(
          (item) => !mentioned.has(item) && !seen.has(item) && inGroup(item),
        )
      : everything.test(lower)
        ? ingredients.filter(inGroup)
        : [];
    const found = ingredients.filter(
      (item) => direct[index].includes(item) || all.includes(item),
    );
    for (const item of found)
      seen.set(item, [...(seen.get(item) ?? []), index + 1]);
    return found;
  });
  return {
    steps: result.map((found, index) =>
      found.map((item) => ({
        item,
        also: seen.get(item).filter((number) => number !== index + 1),
      })),
    ),
    // Zutaten ohne Namen sind nur Mengen und gehören zu nichts.
    missing: ingredients.filter((item) => item.name && !seen.has(item)),
  };
}
