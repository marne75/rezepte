// Vorkochen: einmal kochen, Portionen mit Datum einlagern, später einplanen.
import {
  foods,
  freshness,
  keepsUntil,
  newItem,
  places,
  portions,
  sortedStock,
  stockList,
} from "./bestand.js";
import { evidence, pick } from "./belege.js";
import { button, dialog, field, h, icon, iconButton, notice } from "./dom.js";
import { changeItem } from "./einkauf.js";
import { createMenu } from "./menue-ansicht.js";
import { eatAtOnce } from "./menue.js";
import { newId } from "./modell.js";
import { citer, sourceLinks, sourcesBlock } from "./quellen.js";
import { changeStock, dateBadge } from "./vorratsansicht.js";
import { addMeal, daySelect } from "./wochenansicht.js";
import { addDays, dayOf, formatDay } from "./wochenplan.js";

const count = (value) => `${value} ${value === 1 ? "Portion" : "Portionen"}`;
const readCount = (input) => {
  const value = Number(input.value);
  return Number.isInteger(value) && value >= 1 && value <= 99 ? value : null;
};
const countInput = (value, max = 99) =>
  h("input", {
    type: "number",
    min: "1",
    max: String(max),
    inputmode: "numeric",
    value,
  });

export async function storeDialog(app, recipe, suggested = 2) {
  if (eatAtOnce(recipe))
    return dialog("Portionen einlagern", (close) => [
      h(
        "p",
        {},
        "Dieses Rezept wird sous-vide gegart. Laut Bosch-Handbuch solltest du das sofort essen, nicht länger lagern und nicht wieder erwärmen. Zum Vorkochen eignet es sich deshalb nicht.",
      ),
      h(
        "div",
        { class: "knopfreihe" },
        button("Verstanden", () => close(), { kind: "haupt" }),
      ),
    ]);
  const amount = countInput(suggested);
  const cooked = h("input", {
    type: "date",
    value: dayOf(),
    max: dayOf(),
    onchange: () => show(),
  });
  const food = h(
    "select",
    { onchange: () => show() },
    Object.entries(foods).map(([key, { name }]) =>
      h("option", { value: key }, name),
    ),
  );
  const place = h(
    "select",
    { onchange: () => show() },
    ["kuehl", "gefrier"].map((key) => h("option", { value: key }, places[key])),
  );
  const info = h("p", { class: "status", role: "status" });
  const error = h("p", { class: "fehler", role: "alert" });
  const until = () =>
    /^\d{4}-\d{2}-\d{2}$/.test(cooked.value) && cooked.value <= dayOf()
      ? keepsUntil(food.value, place.value, cooked.value)
      : null;
  function show() {
    error.textContent = "";
    const chosen = foods[food.value];
    const end = until();
    info.replaceChildren(
      ...(place.value === "gefrier" && chosen.months === null
        ? [
            "Rohes Gemüse, Obst und Salat werden beim Auftauen weich. Friere nur den gekochten Teil ein. ",
            sourceLinks([evidence.vzFreeze]),
          ]
        : !end
          ? ["Wähle, wann du gekocht hast."]
          : [
              h("b", {}, `Haltbar bis ${formatDay(end)}. `),
              place.value === "kuehl"
                ? `Bei höchstens 7 °C hält es sich ${chosen.range}. `
                : "Selbstgekochtes hält bei −18 °C 1 bis 3 Monate, Fettes eher kürzer. ",
              sourceLinks([
                evidence[place.value === "kuehl" ? chosen.source : "vzFreeze"],
              ]),
            ]),
    );
  }
  show();
  const saved = await dialog("Portionen einlagern", (close) => [
    h("p", {}, h("b", {}, recipe.title)),
    h(
      "div",
      { class: "raster" },
      field("Portionen", amount),
      field("Gekocht am", cooked),
    ),
    field("Wohin?", place),
    field("Was ist drin?", food),
    info,
    h(
      "p",
      { class: "hinweis" },
      "Vorher schnell abkühlen: Fülle es in mehrere flache Behälter. Nichts mit rohem Ei einlagern.",
    ),
    error,
    h(
      "div",
      { class: "knopfreihe" },
      button("Abbrechen", () => close()),
      button(
        "Einlagern",
        () => {
          const end = until();
          const number = readCount(amount);
          error.textContent = !number
            ? "Gib 1 bis 99 Portionen ein."
            : !end
              ? "So lässt es sich nicht einlagern. Prüfe Datum und Inhalt."
              : end < dayOf()
                ? "Dafür ist es schon zu alt. Iss es nicht mehr."
                : "";
          if (!error.textContent)
            close({
              count: number,
              cooked: cooked.value,
              food: food.value,
              place: place.value,
              until: end,
            });
        },
        { kind: "haupt" },
      ),
    ),
  ]);
  if (!saved) return;
  await changeStock(app, (stock) => ({
    ...stock,
    [newId()]: newItem({
      art: "portion",
      name: recipe.title,
      recipeId: recipe.id,
      ...saved,
    }),
  }));
  notice(
    `${count(saved.count)} bis ${formatDay(saved.until)}. Schreib das Datum auf die Behälter.`,
    { label: "Vorrat öffnen", run: () => app.go("#/vorrat") },
  );
}

async function planPortions(app, item, free) {
  const today = dayOf();
  const last =
    item.place === "kuehl" || item.until < addDays(today, 27)
      ? item.until
      : addDays(today, 27);
  const day = daySelect(today, today, last);
  const amount = countInput(Math.min(2, free), free);
  const error = h("p", { class: "fehler", role: "alert" });
  const chosen = await dialog("Portionen einplanen", (close) => [
    h("p", {}, h("b", {}, item.name)),
    field("Tag", day),
    field(`Portionen (${free} frei)`, amount),
    item.place === "gefrier" &&
      h(
        "p",
        { class: "hinweis" },
        "Lege sie am Abend vorher zum Auftauen in den Kühlschrank.",
      ),
    error,
    h(
      "div",
      { class: "knopfreihe" },
      button("Abbrechen", () => close()),
      button(
        "Einplanen",
        () => {
          const number = readCount(amount);
          if (!number || number > free)
            return (error.textContent = `Gib 1 bis ${free} ein.`);
          close({ day: day.value, count: number });
        },
        { kind: "haupt" },
      ),
    ),
  ]);
  if (!chosen) return false;
  await addMeal(
    app,
    { id: item.recipeId, title: item.name },
    chosen.day,
    chosen.count,
    item.id,
  );
  notice(`Eingeplant für ${formatDay(chosen.day)}.`, {
    label: "Plan öffnen",
    run: () => app.go("#/planen"),
  });
  return true;
}

// Liste der eingelagerten Portionen, null ohne Einträge.
export async function portionList(app, again) {
  const stock = (await app.store.list(stockList)).items;
  const plan = (await app.store.list("wochenplan")).items;
  const rows = sortedStock(stock, "portion")
    .map((item) => ({ item, ...portions(item, plan) }))
    .filter(({ there }) => there > 0);
  if (!rows.length) return null;
  const set = async (item, changes) => {
    await changeStock(app, (all) => changeItem(all, item.id, changes));
    await again();
  };
  return h(
    "ul",
    { class: "gerichte portionsliste" },
    rows.map(({ item, there, planned, free }) =>
      h(
        "li",
        {},
        h(
          "span",
          {},
          item.recipeId
            ? h("a", { href: `#/rezept/${item.recipeId}` }, item.name)
            : h("b", {}, item.name),
          h(
            "small",
            {},
            [
              count(there) + (planned ? `, ${planned} eingeplant` : ""),
              places[item.place],
              item.cooked &&
                `gekocht am ${formatDay(item.cooked, { day: "numeric", month: "numeric" })}`,
            ]
              .filter(Boolean)
              .join(" · "),
          ),
          dateBadge(item),
        ),
        iconButton(`${item.name} ganz entfernen`, "close", async () => {
          await set(item, { gone: true });
          notice(`„${item.name}“ entfernt.`, {
            label: "Rückgängig",
            run: () => set(item, { gone: false }),
          });
        }),
        freshness(item) !== "gesperrt" &&
          h(
            "div",
            { class: "knopfreihe" },
            free > 0 &&
              item.recipeId &&
              item.until >= dayOf() &&
              button(
                "Einplanen",
                async () => {
                  if (await planPortions(app, item, free)) await again();
                },
                { symbol: "calendar" },
              ),
            free > 0 &&
              button("1 gegessen", async () => {
                await set(item, { count: item.count - 1 });
                notice(`1 Portion „${item.name}“ abgezogen.`, {
                  label: "Rückgängig",
                  run: () => set(item, { count: item.count }),
                });
              }),
          ),
      ),
    ),
  );
}

const rules = [
  [
    "Schnell abkühlen",
    "Fülle große Mengen in mehrere flache Behälter, und bringe sie schnell auf unter 7 °C. Zwischen 10 und 60 °C vermehren sich Bakterien.",
    ["bfrToxins", "mealPrep"],
  ],
  [
    "Im Kühlschrank 2 bis 3 Tage",
    "Höchstens 7 °C, besser 5 °C. Mit rohem Gemüse, Obst oder Salat nur bis zum nächsten Tag, mit Fisch 1 bis 2 Tage.",
    ["mealPrep", "vzPrep"],
  ],
  [
    "Im Gefrierfach 1 bis 3 Monate",
    "Bei −18 °C, je fetter, desto kürzer. Gläser nur bis 2 cm unter den Rand füllen. Sahne und Joghurt flocken aus, rohe Kartoffeln werden matschig.",
    ["vzFreeze"],
  ],
  [
    "Über Nacht auftauen",
    "Im Kühlschrank, nicht auf der Arbeitsplatte. Danach bald essen.",
    ["mealPrep", "vzFreeze"],
  ],
  [
    "Richtig heiß machen",
    "Überall mindestens 70 °C für mindestens 2 Minuten. Für Eintopf nennt Bosch: 3D-Rührer, Stufe 4, 75 °C, 20 bis 45 Minuten, 500 bis 3000 ml.",
    ["bfrToxins", "handbook"],
  ],
  [
    "Reis und Nudeln",
    "Besonders schnell kühlen. Manche Bakterien überleben das Kochen, und ihr Gift verschwindet beim Aufwärmen nicht.",
    ["bfrToxins"],
  ],
  [
    "Nicht vorkochen",
    "Sous-vide Gegartes sofort essen, sagt Bosch: nicht lagern, nicht wieder erwärmen. Auch rohes Ei gehört nicht in den Vorrat.",
    ["handbook", "anses"],
  ],
];

export async function batchView(app) {
  const list = h("div", {});
  const sources = pick(rules.flatMap(([, , keys]) => keys));
  const cite = citer(sources);
  async function show() {
    list.replaceChildren(
      (await portionList(app, show)) ??
        h(
          "p",
          { class: "hinweis" },
          "Noch nichts eingelagert. Öffne nach dem Kochen das Rezept, und tippe auf „Einplanen“, dann auf „Portionen einlagern“.",
        ),
    );
  }
  await show();
  return [
    app.backBar("#/planen", "Planen"),
    h(
      "div",
      { class: "editor" },
      h("h1", {}, "Vorkochen"),
      h(
        "p",
        { class: "vorspann" },
        "Einmal kochen, mehrmals essen. Du lagerst Portionen mit Datum ein und planst sie später für einzelne Tage.",
      ),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Kochtag planen"),
        h(
          "p",
          {},
          "Wähle mehrere Gerichte und trage bei „Personen“ ein, wie viele Portionen du von jedem willst. Die App macht daraus Zeitplan und Einkaufsliste.",
        ),
        h(
          "p",
          { class: "hinweis" },
          "In den Cookit passen höchstens 3 Liter. Für mehr kochst du nacheinander.",
        ),
        button("Kochtag anlegen", () => createMenu(app, null, "Kochtag"), {
          kind: "haupt",
          symbol: "plus",
        }),
      ),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Eingelagerte Portionen"),
        list,
      ),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "So bleibt es sicher"),
        h(
          "dl",
          { class: "regeln" },
          rules.map(([title, text, keys]) =>
            h(
              "div",
              {},
              h("dt", {}, title),
              h(
                "dd",
                {},
                text,
                " ",
                keys.map((key) => [cite(key), " "]),
              ),
            ),
          ),
        ),
        h(
          "div",
          { class: "achtung" },
          icon("warning"),
          h(
            "p",
            {},
            "Für Schwangere, Kinder unter 5 Jahren, Ältere und Menschen mit Vorerkrankungen ist Vorgekochtes weniger geeignet. ",
            cite("mealPrep"),
          ),
        ),
      ),
      sourcesBlock(sources, "Abgerufen am 28.12.2026."),
    ),
  ];
}
