// Wochenplan als reine Daten:
// { id: { day, recipeId, title, servings, stock, at, gone } }. „stock“ ist der
// Eintrag im Vorrat, wenn das Essen schon vorgekocht ist.
// Abgeglichen wie die Einkaufsliste: Je Eintrag gewinnt die neuere Änderung.
import { isId } from "./modell.js";
import { scaleAmount, toNumber } from "./mengen.js";
import { ingredientKey } from "./vorrat.js";

export const planPath = "wochenplan.json";

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
export function readPlan(value) {
  const plan = {};
  for (const [id, item] of Object.entries(
    value && typeof value === "object" && !Array.isArray(value) ? value : {},
  ).slice(0, 5000)) {
    if (!isId(id) || !item || !isId(item.recipeId)) continue;
    if (!dayPattern.test(item.day ?? "")) continue;
    plan[id] = {
      day: item.day,
      recipeId: item.recipeId,
      title: typeof item.title === "string" ? item.title.slice(0, 200) : "",
      servings:
        Number.isFinite(item.servings) &&
        item.servings >= 1 &&
        item.servings <= 999
          ? item.servings
          : null,
      ...(isId(item.stock) && { stock: item.stock }),
      at: Number.isFinite(item.at) ? item.at : 0,
      gone: item.gone === true,
    };
  }
  return plan;
}

// Kalendertage als Text in Ortszeit, damit nichts durch Zeitzonen verrutscht.
const two = (value) => String(value).padStart(2, "0");
export const dayOf = (date = new Date()) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
export const toDate = (day) => {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date, 12);
};
export function addDays(day, count) {
  const date = toDate(day);
  date.setDate(date.getDate() + count);
  return dayOf(date);
}
export function weekOf(day) {
  const monday = addDays(day, -((toDate(day).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}
export const formatDay = (day, options) =>
  toDate(day).toLocaleDateString(
    "de-DE",
    options ?? { weekday: "long", day: "numeric", month: "long" },
  );

export const mealsOn = (plan, day) =>
  Object.entries(plan)
    .filter(([, item]) => !item.gone && item.day === day)
    .map(([id, item]) => ({ id, ...item }))
    .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));

const base = {
  g: ["g", 1],
  kg: ["g", 1000],
  ml: ["ml", 1],
  cl: ["ml", 10],
  l: ["ml", 1000],
  liter: ["ml", 1000],
};
function measure(amount) {
  const match = amount.match(/^([\d.,/½¼¾⅓⅔⅛\s]+?)\s*([\p{L}.]*)$/u);
  if (!match) return null;
  const value = toNumber(match[1].trim());
  if (!Number.isFinite(value)) return null;
  const [unit, factor] = base[match[2].toLowerCase()] ?? [match[2], 1];
  return { value: value * factor, unit };
}
const show = ({ value, unit }) => {
  const big = { g: "kg", ml: "l" }[unit];
  const [shown, name] =
    big && value >= 1000 ? [value / 1000, big] : [value, unit];
  return [
    shown.toLocaleString("de-DE", {
      maximumFractionDigits: 2,
      useGrouping: false,
    }),
    name,
  ]
    .filter(Boolean)
    .join(" ");
};

// Fasst die Zutaten mehrerer Gerichte zusammen. Addiert wird nur, was
// dieselbe Einheit hat; alles andere steht nebeneinander.
export function combineIngredients(meals) {
  const lines = new Map();
  for (const { recipe, factor } of meals)
    for (const item of recipe.ingredients) {
      if (!item.name) continue;
      const key = ingredientKey(item.name) || item.name;
      const line = lines.get(key) ?? {
        name: item.name,
        sums: [],
        others: [],
        from: new Set(),
      };
      lines.set(key, line);
      line.from.add(recipe.title);
      const amount = scaleAmount(item.amount, factor);
      if (!amount) continue;
      const found = measure(amount);
      if (!found) {
        if (!line.others.includes(amount)) line.others.push(amount);
        continue;
      }
      const sum = line.sums.find(({ unit }) => unit === found.unit);
      if (sum) sum.value += found.value;
      else line.sums.push(found);
    }
  return [...lines.values()]
    .map(({ name, sums, others, from }) => ({
      text: [[...sums.map(show), ...others].join(" + "), name]
        .filter(Boolean)
        .join(" "),
      name,
      from: [...from],
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));
}
