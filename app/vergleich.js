// Vergleicht zwei Rezepte Zeile für Zeile. Reine Funktionen.
import {
  averageStars,
  deviceSentence,
  formatMinutes,
  sortedDiary,
} from "./modell.js";
import { ingredientKey } from "./vorrat.js";

export const rootOf = (recipe) => recipe.variantOf ?? recipe.id;
// Alle Fassungen eines Rezepts außer ihm selbst, das Original zuerst.
export const variantsOf = (recipe, recipes) =>
  recipes
    .filter(
      (other) => other.id !== recipe.id && rootOf(other) === rootOf(recipe),
    )
    .sort(
      (a, b) =>
        Boolean(a.variantOf) - Boolean(b.variantOf) ||
        a.createdAt - b.createdAt,
    );

const stars = (recipe) => {
  const average = averageStars(recipe);
  return average === null
    ? ""
    : `${average.toLocaleString("de-DE")} von 5 Sternen`;
};
const notes = (recipe) =>
  sortedDiary(recipe)
    .filter(({ note }) => note)
    .slice(0, 3)
    .map(({ note }) => note)
    .join("\n");
const stepText = (step) =>
  step
    ? [step.text, step.device && `Cookit: ${deviceSentence(step.device)}`]
        .filter(Boolean)
        .join("\n")
    : "";

export function compare(a, b) {
  const row = (label, left, right) => ({
    label,
    a: left || "",
    b: right || "",
    same: (left || "") === (right || ""),
  });
  const both = (label, read) => row(label, read(a), read(b));

  const lines = new Map();
  for (const [side, recipe] of [
    ["a", a],
    ["b", b],
  ])
    for (const item of recipe.ingredients) {
      const key = ingredientKey(item.name) || item.name;
      const line = lines.get(key) ?? { name: item.name, a: [], b: [] };
      lines.set(key, line);
      line[side].push(item.amount || "dabei");
    }

  const count = Math.max(a.steps.length, b.steps.length);
  return [
    {
      title: "So hat es geschmeckt",
      rows: [
        both("Bewertung", stars),
        both("Deine Notizen", notes),
        both("Gekocht", ({ diary }) => diary?.length && `${diary.length}-mal`),
      ],
    },
    {
      title: "Auf einen Blick",
      rows: [
        both(
          "Menge",
          ({ servings, servingsUnit }) =>
            servings && `${servings} ${servingsUnit}`,
        ),
        both(
          "Vorbereitung",
          ({ prepMinutes }) => prepMinutes && formatMinutes(prepMinutes),
        ),
        both(
          "Garzeit",
          ({ cookMinutes }) => cookMinutes && formatMinutes(cookMinutes),
        ),
      ],
    },
    {
      title: "Zutaten",
      rows: [...lines.values()].map((line) =>
        row(line.name, line.a.join(" + "), line.b.join(" + ")),
      ),
    },
    {
      title: "Zubereitung",
      rows: Array.from({ length: count }, (_, index) => {
        const [left, right] = [a.steps[index], b.steps[index]];
        const title = left?.title || right?.title;
        return row(
          `Schritt ${index + 1}${title ? `: ${title}` : ""}`,
          stepText(left),
          stepText(right),
        );
      }),
    },
  ].map((part) => ({
    ...part,
    // Was auf beiden Seiten leer ist, sagt nichts aus.
    rows: part.rows.filter((item) => item.a || item.b),
  }));
}
