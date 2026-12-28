// Versuchsreihen: Nur ein Wert ändert sich, alles andere bleibt gleich.
// Reihen und einzelne Versuche sind eigene Einträge, damit beim Abgleich
// zweier Geräte kein Versuch verloren geht.
import { isId } from "./modell.js";
import { toNumber } from "./mengen.js";

export const trialList = "versuche";
export const trialPath = "versuche.json";
const text = (value, max) =>
  typeof value === "string" ? value.slice(0, max) : "";

export function readTrials(value) {
  const entries = {};
  for (const [id, item] of Object.entries(
    value && typeof value === "object" && !Array.isArray(value) ? value : {},
  ).slice(0, 5000)) {
    if (!isId(id) || !item) continue;
    const common = {
      at: Number.isFinite(item.at) ? item.at : 0,
      gone: item.gone === true,
    };
    if (item.art === "reihe")
      entries[id] = {
        art: "reihe",
        title: text(item.title, 200),
        factor: text(item.factor, 80),
        unit: text(item.unit, 40),
        same: text(item.same, 1000),
        question: text(item.question, 500),
        planned: (Array.isArray(item.planned) ? item.planned : [])
          .filter((entry) => typeof entry === "string" && entry.trim())
          .slice(0, 20)
          .map((entry) => entry.slice(0, 40)),
        recipeId: isId(item.recipeId) ? item.recipeId : "",
        ...common,
      };
    else if (item.art === "versuch" && isId(item.series))
      entries[id] = {
        art: "versuch",
        series: item.series,
        value: text(item.value, 40),
        stars:
          Number.isInteger(item.stars) && item.stars >= 1 && item.stars <= 5
            ? item.stars
            : null,
        note: text(item.note, 2000),
        date: /^\d{4}-\d{2}-\d{2}$/.test(item.date ?? "") ? item.date : "",
        ...common,
      };
  }
  return entries;
}

export const seriesList = (entries) =>
  Object.entries(entries)
    .filter(([, item]) => item.art === "reihe" && !item.gone)
    .map(([id, item]) => ({ id, ...item }))
    .sort((a, b) => b.at - a.at);

const numeric = (value) => {
  const clean = value.trim();
  return /^[\d.,]+$/.test(clean) ? toNumber(clean) : NaN;
};
const compare = (a, b) => {
  const [x, y] = [numeric(a), numeric(b)];
  return Number.isFinite(x) && Number.isFinite(y)
    ? x - y
    : a.localeCompare(b, "de", { numeric: true });
};
const sameValue = (a, b) => compare(a.trim(), b.trim()) === 0;

// Nach dem geänderten Wert geordnet, gleiche Werte nach Datum.
export const runsOf = (entries, series) =>
  Object.entries(entries)
    .filter(
      ([, item]) =>
        item.art === "versuch" && !item.gone && item.series === series,
    )
    .map(([id, item]) => ({ id, ...item }))
    .sort(
      (a, b) =>
        compare(a.value, b.value) ||
        a.date.localeCompare(b.date) ||
        a.at - b.at,
    );

// Je Wert der Durchschnitt der Sterne.
export function results(runs) {
  const groups = [];
  for (const run of runs) {
    const group = groups.find(({ value }) => sameValue(value, run.value));
    if (group) group.runs.push(run);
    else groups.push({ value: run.value.trim(), runs: [run] });
  }
  return groups.map((group) => {
    const rated = group.runs.filter(({ stars }) => stars !== null);
    return {
      ...group,
      stars: rated.length
        ? rated.reduce((sum, { stars }) => sum + stars, 0) / rated.length
        : null,
    };
  });
}

// Erst mit zwei bewerteten Werten gibt es etwas zu vergleichen.
export function bestOf(groups) {
  const rated = groups.filter(({ stars }) => stars !== null);
  if (rated.length < 2) return [];
  const top = Math.max(...rated.map(({ stars }) => stars));
  const best = rated.filter(({ stars }) => stars === top);
  return best.length === rated.length ? [] : best;
}

export const openValues = (series, runs) =>
  series.planned.filter(
    (value) => !runs.some((run) => sameValue(run.value, value)),
  );

// Vorschlag für den nächsten Versuch: die Mitte zwischen dem besten Wert und
// seinem besseren Nachbarn. Nie außerhalb dessen, was schon probiert wurde.
export function nextValue(groups) {
  const best = bestOf(groups);
  if (best.length !== 1) return null;
  const rated = groups
    .filter(
      ({ value, stars }) => stars !== null && Number.isFinite(numeric(value)),
    )
    .map(({ value, stars }) => ({ number: numeric(value), stars, value }));
  const index = rated.findIndex(({ value }) => value === best[0].value);
  if (index < 0) return null;
  const near = [rated[index - 1], rated[index + 1]]
    .filter(Boolean)
    .sort((a, b) => b.stars - a.stars)[0];
  if (!near) return null;
  const from = rated[index].number;
  // Ganze Zahlen bleiben ganz, sonst eine Nachkommastelle.
  const whole = Number.isInteger(from) && Number.isInteger(near.number);
  const scale = whole ? 1 : 10;
  const middle = Math.round(((from + near.number) / 2) * scale) / scale;
  return middle === from || middle === near.number
    ? null
    : middle.toLocaleString("de-DE", { useGrouping: false });
}
