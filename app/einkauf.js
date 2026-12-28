// Einkaufsliste als reine Daten: { id: { text, from, done, at, gone } }.
// Beim Zusammenführen zweier Geräte gewinnt je Eintrag die neuere Änderung.
import { isId, newId } from "./modell.js";

export const listPath = "einkaufsliste.json";
const keepGone = 60 * 24 * 3600 * 1000;

export function readItems(value) {
  const items = {};
  for (const [id, item] of Object.entries(
    value && typeof value === "object" && !Array.isArray(value) ? value : {},
  ).slice(0, 5000)) {
    if (!isId(id) || !item || typeof item.text !== "string") continue;
    items[id] = {
      text: item.text.slice(0, 300),
      from: typeof item.from === "string" ? item.from.slice(0, 200) : "",
      done: item.done === true,
      at: Number.isFinite(item.at) ? item.at : 0,
      gone: item.gone === true,
    };
  }
  return items;
}

export function mergeItems(a, b, now = Date.now()) {
  const merged = {};
  for (const id of [
    ...new Set([...Object.keys(a), ...Object.keys(b)]),
  ].sort()) {
    const [x, y] = [a[id], b[id]];
    let item = !x || (y && y.at > x.at) ? y : x;
    // Gleichzeitig geändert: auf beiden Geräten dasselbe Ergebnis.
    if (x && y && x.at === y.at)
      item = {
        ...x,
        ...("done" in x && { done: x.done || y.done }),
        gone: x.gone || y.gone,
      };
    if (item.gone && now - item.at > keepGone) continue;
    merged[id] = item;
  }
  return merged;
}

export const addItems = (items, texts, from = "", now = Date.now()) => ({
  ...items,
  ...Object.fromEntries(
    texts.map((text, index) => [
      newId(),
      { text, from, done: false, at: now + index, gone: false },
    ]),
  ),
});
// Ersetzt die offenen Einträge einer Herkunft. Gekauftes bleibt abgehakt.
export function replaceItems(items, texts, from, now = Date.now()) {
  const next = { ...items };
  const bought = new Set();
  for (const [id, item] of Object.entries(items)) {
    if (item.gone || item.from !== from) continue;
    if (item.done) bought.add(item.text);
    else next[id] = { ...item, gone: true, at: Math.max(now, item.at + 1) };
  }
  return addItems(
    next,
    texts.filter((text) => !bought.has(text)),
    from,
    now,
  );
}
export const changeItem = (items, id, changes, now = Date.now()) =>
  items[id]
    ? {
        ...items,
        [id]: {
          ...items[id],
          ...changes,
          at: Math.max(now, items[id].at + 1),
        },
      }
    : items;
// Offene Einträge zuerst, je in der Reihenfolge des Hinzufügens.
export const visibleItems = (items) =>
  Object.entries(items)
    .filter(([, item]) => !item.gone)
    .map(([id, item]) => ({ id, ...item }))
    .sort(
      (a, b) =>
        a.done - b.done || a.from.localeCompare(b.from, "de") || a.at - b.at,
    );
