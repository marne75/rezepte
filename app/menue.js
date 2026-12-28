// Menü als reine Daten: mehrere Gerichte, eine Essenszeit, ein gemeinsamer
// Zeitplan rückwärts von dort. Form je Eintrag:
// { title, day, time, persons, dishes, have, at, gone }.
// Abgeglichen wie die Einkaufsliste: Je Menü gewinnt die neuere Änderung.
import { timesInText } from "./kochen.js";
import { isId, newId } from "./modell.js";
import { ingredientKey } from "./vorrat.js";
import { addDays, combineIngredients, dayOf } from "./wochenplan.js";

export const menuPath = "menues.json";

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const isDay = (value) => dayPattern.test(value ?? "");
export const isTime = (value) => timePattern.test(value ?? "");
const text = (value, max) =>
  typeof value === "string" ? value.slice(0, max) : "";
const whole = (value, min, max) =>
  Number.isInteger(value) && value >= min && value <= max ? value : null;
const amount = (value) =>
  Number.isFinite(value) && value >= 1 && value <= 999 ? value : null;
export const maxDays = 3;

export function readMenus(value) {
  const menus = {};
  for (const [id, item] of Object.entries(
    value && typeof value === "object" && !Array.isArray(value) ? value : {},
  ).slice(0, 1000)) {
    if (!isId(id) || !item || !isDay(item.day) || !isTime(item.time)) continue;
    menus[id] = {
      title: text(item.title, 200),
      day: item.day,
      time: item.time,
      persons: amount(item.persons),
      dishes: (Array.isArray(item.dishes) ? item.dishes : [])
        .filter((dish) => dish && isId(dish.recipeId))
        .slice(0, 30)
        .map((dish) => ({
          id: isId(dish.id) ? dish.id : newId(),
          recipeId: dish.recipeId,
          title: text(dish.title, 200),
          servings: amount(dish.servings),
          // Fertig: „days“ Tage vorher um „readyAt“ oder am selben Tag
          // „before“ Minuten vor dem Essen.
          days: whole(dish.days, 0, maxDays) ?? 0,
          readyAt: isTime(dish.readyAt) ? dish.readyAt : "18:00",
          before: whole(dish.before, 0, 1439) ?? 0,
          // Eigene Dauer, wenn die Zeiten im Rezept fehlen oder nicht passen.
          minutes: whole(dish.minutes, 1, 9999),
        })),
      // Zutaten, die von Hand an- oder abgewählt wurden: true heißt „habe ich“.
      have: Object.fromEntries(
        Object.entries(
          item.have && typeof item.have === "object" ? item.have : {},
        )
          .filter(([key, own]) => key.length <= 300 && typeof own === "boolean")
          .slice(0, 500),
      ),
      at: Number.isFinite(item.at) ? item.at : 0,
      gone: item.gone === true,
    };
  }
  return menus;
}

export const newDish = (recipe, menu, today = dayOf()) => ({
  id: newId(),
  recipeId: recipe.id,
  title: recipe.title,
  servings:
    recipe.servings &&
    menu.persons &&
    /^(?:portion|person)/i.test(recipe.servingsUnit)
      ? menu.persons
      : recipe.servings,
  // Kuchen gelingt entspannter am Vortag, wenn dafür noch Zeit ist.
  days: recipe.category === "Kuchen & Gebäck" && menu.day > today ? 1 : 0,
  readyAt: "18:00",
  before: 0,
  minutes: null,
});

export const sortedMenus = (menus) =>
  Object.entries(menus)
    .filter(([, item]) => !item.gone)
    .map(([id, item]) => ({ id, ...item }))
    .sort((a, b) => `${a.day} ${a.time}`.localeCompare(`${b.day} ${b.time}`));

// ---------- Zeitplan ----------
const minute = 60000;
// Uhrzeiten gelten in Ortszeit, auch über eine Zeitumstellung hinweg.
function moment(day, time, before = 0) {
  const [year, month, date] = day.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, date, hours, minutes - before).getTime();
}
export const clockTime = (at) =>
  new Date(at).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });

const stepText = (step) => `${step.title}. ${step.text}`;
const usesCookit = (step) =>
  step.device !== null || /\bcookit\b|sous-?vide/i.test(stepText(step));
// Sous-vide-Gegartes soll man nach dem Bosch-Handbuch (S. 61 bis 64) sofort essen.
export const eatAtOnce = (recipe) =>
  recipe.steps.some((step) => /sous-?vide/i.test(stepText(step)));
// Bekannte Mindestdauer eines Schritts in Minuten, sonst 0.
const knownMinutes = (step) =>
  Math.max(step.device?.seconds ?? 0, ...timesInText(step.text), 0) / 60;

export function durationOf(dish, recipe) {
  if (dish.minutes) return dish.minutes;
  return (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0) || null;
}

// Wann der Cookit höchstens belegt ist: frühestens nach den bekannten Zeiten
// davor, spätestens bis zu den bekannten Zeiten danach. Genauer weiß es das
// Rezept nicht, deshalb meldet der Plan eher zu viel als zu wenig.
function deviceWindow(recipe, start, ready) {
  const used = recipe.steps.map(usesCookit);
  const first = used.indexOf(true);
  if (first === -1) return null;
  const last = used.lastIndexOf(true);
  const sum = (steps) =>
    steps.reduce((total, step) => total + knownMinutes(step), 0) * minute;
  const from = start + sum(recipe.steps.slice(0, first));
  const to = ready - sum(recipe.steps.slice(last + 1));
  // Widersprüchliche Zeitangaben: dann gilt die ganze Kochzeit.
  return from < to ? { from, to } : { from: start, to: ready };
}

export function schedule(menu, byId, now = Date.now()) {
  const eat = moment(menu.day, menu.time);
  const planned = [];
  const open = [];
  for (const dish of menu.dishes) {
    const recipe = byId.get(dish.recipeId);
    const minutes = recipe && durationOf(dish, recipe);
    if (!minutes) {
      open.push({ dish, recipe });
      continue;
    }
    const ready = dish.days
      ? moment(addDays(menu.day, -dish.days), dish.readyAt)
      : moment(menu.day, menu.time, dish.before);
    const start = ready - minutes * minute;
    const known = recipe.steps.reduce(
      (total, step) => total + knownMinutes(step),
      0,
    );
    planned.push({
      dish,
      recipe,
      minutes,
      start,
      ready,
      // Nur mit unveränderten Rezeptzeiten ist die Aufteilung bekannt.
      cookAt:
        !dish.minutes && recipe.prepMinutes && recipe.cookMinutes
          ? ready - recipe.cookMinutes * minute
          : null,
      window: deviceWindow(recipe, start, ready),
      short: known > minutes ? Math.ceil(known) : null,
      atOnce: eatAtOnce(recipe) && ready < eat,
    });
  }
  planned.sort((a, b) => a.start - b.start || a.ready - b.ready);

  const conflicts = [];
  planned.forEach((a, index) => {
    for (const b of planned.slice(index + 1)) {
      if (!a.window || !b.window) continue;
      const from = Math.max(a.window.from, b.window.from);
      const to = Math.min(a.window.to, b.window.to);
      if (from < to) conflicts.push({ a, b, from, to });
    }
  });

  const events = planned.flatMap((entry) => [
    {
      at: entry.start,
      kind: entry.cookAt === null ? "start" : "prep",
      entry,
    },
    ...(entry.cookAt === null
      ? []
      : [{ at: entry.cookAt, kind: "cook", entry }]),
    ...(entry.ready < eat ? [{ at: entry.ready, kind: "ready", entry }] : []),
  ]);
  if (planned.length) events.push({ at: eat, kind: "eat", entry: null });
  events.sort((a, b) => a.at - b.at);
  return {
    eat,
    planned,
    open,
    events,
    conflicts,
    late: planned.filter(({ start }) => start < now && eat > now),
    night: planned.filter(({ start }) => new Date(start).getHours() < 5),
  };
}

// Zieht ein Gericht so weit vor, dass der Cookit frei ist, bevor das andere
// ihn braucht. Die Pause zum Ausspülen ist eine Annahme der App.
export const rinseMinutes = 10;
export function moveBefore(menu, entry, other) {
  if (eatAtOnce(entry.recipe)) return null;
  const by = entry.window.to - (other.window.from - rinseMinutes * minute);
  if (by <= 0) return null;
  const ready = new Date(entry.ready - by);
  const day = dayOf(ready);
  let days = 0;
  while (days <= maxDays && addDays(menu.day, -days) !== day) days++;
  if (days > maxDays) return null;
  const two = (value) => String(value).padStart(2, "0");
  return days
    ? {
        days,
        readyAt: `${two(ready.getHours())}:${two(ready.getMinutes())}`,
        before: 0,
      }
    : {
        days: 0,
        before: Math.round(
          (moment(menu.day, menu.time) - ready.getTime()) / minute,
        ),
      };
}

// ---------- Einkauf ----------
export const menuLines = (menu, byId) =>
  combineIngredients(
    menu.dishes
      .filter((dish) => byId.has(dish.recipeId))
      .map((dish) => {
        const recipe = byId.get(dish.recipeId);
        return {
          recipe,
          factor:
            recipe.servings && dish.servings
              ? dish.servings / recipe.servings
              : 1,
        };
      }),
  ).map((line) => ({ ...line, key: ingredientKey(line.name) || line.name }));
