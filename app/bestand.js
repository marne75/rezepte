// Vorrat als reine Daten: Zutaten und vorgekochte Portionen mit Datum.
// { art, name, amount, count, place, until, strict, cooked, food, recipeId, at, gone }
// Abgeglichen wie die Einkaufsliste: Je Eintrag gewinnt die neuere Änderung.
import { isId } from "./modell.js";
import { cookable, ingredientKey } from "./vorrat.js";
import { addDays, dayOf } from "./wochenplan.js";

export const stockList = "vorraete";
export const stockPath = "vorrat.json";
export const places = {
  kuehl: "Kühlschrank",
  gefrier: "Gefrierfach",
  schrank: "Vorratsschrank",
};
const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? "");
const text = (value, max) =>
  typeof value === "string" ? value.slice(0, max) : "";

// Wie lange Vorgekochtes hält. Alle Werte mit Quelle in belege.js.
// days: im Kühlschrank bei höchstens 7 °C, months: bei −18 °C.
export const foods = {
  gar: {
    name: "Alles durchgegart",
    days: 3,
    range: "2 bis 3 Tage",
    months: 3,
    source: "mealPrep",
  },
  fisch: {
    name: "Mit Fisch",
    days: 2,
    range: "1 bis 2 Tage",
    months: 3,
    source: "vzPrep",
  },
  roh: {
    name: "Mit rohem Gemüse, Obst oder Salat",
    days: 1,
    range: "1 Tag",
    months: null,
    source: "mealPrep",
  },
};
export function keepsUntil(food, place, cooked) {
  const { days, months } = foods[food];
  if (place === "kuehl") return addDays(cooked, days);
  // Drei Monate als 90 Tage: einfach und nie zu lang.
  return months === null ? null : addDays(cooked, months * 30);
}

export function readStock(value) {
  const stock = {};
  for (const [id, item] of Object.entries(
    value && typeof value === "object" && !Array.isArray(value) ? value : {},
  ).slice(0, 5000)) {
    if (!isId(id) || !item || !text(item.name, 200).trim()) continue;
    const portion = item.art === "portion";
    if (portion && !(Number.isInteger(item.count) && item.count >= 0)) continue;
    stock[id] = {
      art: portion ? "portion" : "zutat",
      name: text(item.name, 200),
      amount: text(item.amount, 60),
      count: portion ? Math.min(item.count, 999) : null,
      place: Object.hasOwn(places, item.place) ? item.place : "",
      until: isDay(item.until) ? item.until : "",
      strict: item.strict === true,
      cooked: isDay(item.cooked) ? item.cooked : "",
      food: Object.hasOwn(foods, item.food) ? item.food : "gar",
      recipeId: isId(item.recipeId) ? item.recipeId : "",
      at: Number.isFinite(item.at) ? item.at : 0,
      gone: item.gone === true,
    };
  }
  return stock;
}

export const newItem = (changes, now = Date.now()) => ({
  art: "zutat",
  name: "",
  amount: "",
  count: null,
  place: "",
  until: "",
  strict: false,
  cooked: "",
  food: "gar",
  recipeId: "",
  at: now,
  gone: false,
  ...changes,
});

// Eingeplante Portionen bleiben im Vorrat, bis ihr Tag vorbei ist.
export function portions(item, plan, today = dayOf()) {
  const meals = Object.values(plan).filter(
    (meal) => !meal.gone && meal.stock === item.id,
  );
  const sum = (list) =>
    list.reduce((total, { servings }) => total + (servings ?? 0), 0);
  const there = item.count - sum(meals.filter(({ day }) => day < today));
  const planned = sum(meals.filter(({ day }) => day >= today));
  return { there, planned, free: Math.max(0, there - planned) };
}

// Mit Datum zuerst, das früheste oben.
export const sortedStock = (stock, art) =>
  Object.entries(stock)
    .filter(([, item]) => !item.gone && item.art === art)
    .map(([id, item]) => ({ id, ...item }))
    .sort(
      (a, b) =>
        (a.until || "9999").localeCompare(b.until || "9999") ||
        a.name.localeCompare(b.name, "de"),
    );

// „gesperrt“: nicht mehr essen. „pruefen“: Mindesthaltbarkeit vorbei.
export function freshness(item, today = dayOf()) {
  if (!item.until) return "offen";
  if (item.until < today)
    return item.place !== "gefrier" && (item.strict || item.art === "portion")
      ? "gesperrt"
      : "pruefen";
  const soon = item.place === "gefrier" ? 14 : item.art === "portion" ? 1 : 3;
  return item.until <= addDays(today, soon) ? "bald" : "gut";
}

const usable = (item, today) =>
  item.art === "zutat" && !item.gone && freshness(item, today) !== "gesperrt";
export const availableNames = (stock, today = dayOf()) =>
  Object.values(stock)
    .filter((item) => usable(item, today))
    .map(({ name }) => name);

// Rezepte wie bei „cookable“, dazu, was sie vom bald Ablaufenden verbrauchen.
export function suggestions(recipes, stock, today = dayOf()) {
  const soon = sortedStock(stock, "zutat").filter((item) =>
    ["bald", "pruefen"].includes(freshness(item, today)),
  );
  return cookable(recipes, availableNames(stock, today))
    .map((found) => ({
      ...found,
      saves: soon.filter(
        ({ name }) => cookable([found.recipe], [name]).length > 0,
      ),
    }))
    .sort(
      (a, b) =>
        a.missing.length - b.missing.length || b.saves.length - a.saves.length,
    );
}

// Gekauftes übernehmen. Was ohne Datum schon dasteht, kommt nicht doppelt.
export function newNames(items, stock) {
  const known = new Set(
    Object.values(stock)
      .filter((item) => !item.gone && item.art === "zutat" && !item.until)
      .map(({ name }) => ingredientKey(name)),
  );
  return items.filter(({ name }) => {
    const key = ingredientKey(name) || name;
    if (!name || known.has(key)) return false;
    known.add(key);
    return true;
  });
}

// Vor dem 28.12.2026 war der Vorrat eine einfache Namensliste je Gerät.
export async function moveOldPantry(store, newId) {
  const names = await store.value("vorrat");
  if (!Array.isArray(names)) return;
  await store.changeList(
    (stock) => ({
      ...stock,
      ...Object.fromEntries(
        newNames(
          names.map((name) => ({ name: String(name) })),
          stock,
        ).map(({ name }) => [newId(), newItem({ name })]),
      ),
    }),
    stockList,
  );
  await store.removeValue("vorrat");
}
