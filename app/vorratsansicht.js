// Vorrat: Zutaten und vorgekochte Portionen, was bald weg muss und was sich
// daraus kochen lässt.
import {
  availableNames,
  freshness,
  newItem,
  newNames,
  places,
  sortedStock,
  stockList,
  suggestions,
} from "./bestand.js";
import { evidence } from "./belege.js";
import { button, dialog, field, h, icon, iconButton, notice } from "./dom.js";
import { addItems, changeItem } from "./einkauf.js";
import { newId, parseIngredient } from "./modell.js";
import { sourceLinks } from "./quellen.js";
import { portionList } from "./vorkochen-ansicht.js";
import {
  basics,
  commonIngredients,
  ingredientKey,
  splitPantry,
} from "./vorrat.js";
import { formatDay } from "./wochenplan.js";

const short = { day: "numeric", month: "numeric", year: "2-digit" };
export const changeStock = async (app, change) => {
  await app.store.changeList(change, stockList);
  app.scheduleSync();
};
export const addToStock = (app, items) =>
  changeStock(app, (stock) => ({
    ...stock,
    ...Object.fromEntries(
      newNames(items, stock).map(({ name, amount }) => [
        newId(),
        newItem({ name, amount }),
      ]),
    ),
  }));

export function dateBadge(item) {
  const state = freshness(item);
  if (state === "offen") return null;
  const day = formatDay(item.until, short);
  const label =
    state === "gesperrt"
      ? `Nicht mehr essen, war bis ${day}`
      : state === "pruefen"
        ? item.place === "gefrier"
          ? `Seit ${day} über der empfohlenen Zeit`
          : `Seit ${day} abgelaufen, bitte prüfen`
        : `bis ${day}`;
  return h("span", { class: `frist ist-${state}` }, label);
}

// Liefert die geänderten Felder oder nichts.
function itemDialog(item) {
  const name = h("input", { value: item.name, maxlength: "200" });
  const amount = h("input", {
    value: item.amount,
    maxlength: "60",
    placeholder: "Zum Beispiel 500 g",
  });
  const place = h(
    "select",
    { value: item.place },
    [["", "Nicht angegeben"], ...Object.entries(places)].map(([key, label]) =>
      h("option", { value: key }, label),
    ),
  );
  const until = h("input", { type: "date", value: item.until });
  const strict = h("input", { type: "checkbox", checked: item.strict });
  return dialog("Zutat im Vorrat", (close) => [
    field("Name", name),
    h("div", { class: "raster" }, field("Menge", amount), field("Wo?", place)),
    field("Datum auf der Packung", until),
    h(
      "label",
      { class: "haken" },
      strict,
      h(
        "span",
        {},
        "Dort steht „zu verbrauchen bis“",
        h(
          "small",
          {},
          "Zum Beispiel bei Hackfleisch und frischem Fisch. Danach nicht mehr essen.",
        ),
      ),
    ),
    h(
      "p",
      { class: "hinweis" },
      "Beide Daten gelten nur für die geschlossene Packung. Hast du sie geöffnet, trage ein früheres Datum ein. ",
      sourceLinks([evidence.dates]),
    ),
    h(
      "div",
      { class: "knopfreihe" },
      button("Abbrechen", () => close()),
      button(
        "Speichern",
        () => {
          if (!name.value.trim()) return name.focus();
          close({
            name: name.value.trim(),
            amount: amount.value.trim(),
            place: place.value,
            until: until.value,
            strict: strict.checked,
          });
        },
        { kind: "haupt" },
      ),
    ),
  ]);
}

export async function pantryView(app) {
  const recipes = await app.recipes();
  const common = commonIngredients(recipes);
  let stock = {};
  const soon = h("div", {});
  const items = h("ul", { class: "gerichte", "aria-label": "Zutaten" });
  const quick = h("div", { class: "schnellwahl" });
  const cooked = h("div", {});
  const results = h("div", { class: "treffer" });
  const status = h("p", { class: "anzahl", role: "status" });
  const input = h("input", {
    placeholder: "Zum Beispiel Eier, 500 g Tomaten",
    "aria-label": "Vorhandene Zutat",
    maxlength: "300",
    autocapitalize: "sentences",
    enterkeyhint: "done",
    onkeydown: (event) => {
      if (event.key === "Enter" && !event.isComposing) add();
    },
  });
  const change = async (update) => {
    await changeStock(app, update);
    await show();
  };
  async function add() {
    const found = splitPantry(input.value).map(parseIngredient);
    input.value = "";
    input.focus();
    if (!found.length) return;
    await addToStock(app, found);
    await show();
  }
  const row = (item) =>
    h(
      "li",
      {},
      h(
        "span",
        {},
        h("b", {}, item.name),
        h(
          "small",
          {},
          [item.amount, places[item.place]].filter(Boolean).join(" · "),
          " ",
          dateBadge(item),
        ),
      ),
      iconButton(`${item.name}: Datum, Menge oder Ort ändern`, "edit", () =>
        edit(item),
      ),
      iconButton(`${item.name} entfernen`, "close", async () => {
        await change((all) => changeItem(all, item.id, { gone: true }));
        notice(`„${item.name}“ entfernt.`, {
          label: "Rückgängig",
          run: () => change((all) => changeItem(all, item.id, { gone: false })),
        });
      }),
    );
  async function edit(item) {
    const changes = await itemDialog(item);
    if (changes) await change((all) => changeItem(all, item.id, changes));
  }

  async function show() {
    stock = (await app.store.list(stockList)).items;
    const all = sortedStock(stock, "zutat");
    items.replaceChildren(...all.map(row));
    const urgent = all.filter((item) =>
      ["bald", "pruefen", "gesperrt"].includes(freshness(item)),
    );
    soon.replaceChildren(
      ...(urgent.length
        ? [
            h(
              "div",
              { class: "achtung" },
              icon("clock"),
              h(
                "div",
                {},
                h("b", {}, "Bald aufbrauchen"),
                h(
                  "ul",
                  { class: "punkte" },
                  urgent.map((item) =>
                    h("li", {}, item.name, " ", dateBadge(item)),
                  ),
                ),
              ),
            ),
          ]
        : []),
    );
    const keys = new Set(all.map(({ name }) => ingredientKey(name)));
    const open = common.filter((name) => !keys.has(ingredientKey(name)));
    quick.replaceChildren(
      ...(open.length
        ? [
            h("p", { class: "hinweis" }, "Oft in deinen Rezepten:"),
            h(
              "div",
              { class: "knopfreihe" },
              open.map((name) =>
                h(
                  "button",
                  {
                    type: "button",
                    class: "vorschlagswort",
                    onclick: async () => {
                      await addToStock(app, [{ name, amount: "" }]);
                      await show();
                    },
                  },
                  icon("plus"),
                  name,
                ),
              ),
            ),
          ]
        : []),
    );
    const portions = await portionList(app, show);
    cooked.replaceChildren(
      ...(portions
        ? [
            h(
              "section",
              { class: "block" },
              h("h2", {}, "Vorgekocht"),
              portions,
            ),
          ]
        : []),
    );
    const names = availableNames(stock);
    const found = names.length ? suggestions(recipes, stock) : [];
    const ready = found.filter(({ missing }) => !missing.length).length;
    status.textContent = !recipes.length
      ? "Deine Sammlung ist noch leer. Lege zuerst ein Rezept an."
      : !names.length
        ? "Trage ein, was du da hast. Die passenden Rezepte erscheinen hier."
        : !found.length
          ? "Keines deiner Rezepte braucht diese Zutaten."
          : ready
            ? `${ready} ${ready === 1 ? "Rezept kannst" : "Rezepte kannst"} du sofort kochen.`
            : "Für diese Rezepte fehlt nur noch etwas.";
    results.replaceChildren(...found.slice(0, 30).map(result));
  }
  const result = ({ recipe, missing, saves }) =>
    h(
      "article",
      { class: missing.length ? "" : "komplett" },
      h("h3", {}, h("a", { href: `#/rezept/${recipe.id}` }, recipe.title)),
      saves.length > 0 &&
        h(
          "p",
          { class: "frist ist-bald" },
          `Verbraucht: ${saves.map(({ name }) => name).join(", ")}`,
        ),
      missing.length
        ? [
            h(
              "p",
              {},
              h(
                "b",
                {},
                missing.length === 1
                  ? "1 Zutat fehlt: "
                  : `${missing.length} Zutaten fehlen: `,
              ),
              missing
                .slice(0, 8)
                .map((item) => item.name)
                .join(", ") + (missing.length > 8 ? " und mehr" : ""),
            ),
            button(
              "Fehlendes auf die Einkaufsliste",
              async () => {
                await app.store.changeList((list) =>
                  addItems(
                    list,
                    missing.map((item) =>
                      [item.amount, item.name].filter(Boolean).join(" "),
                    ),
                    recipe.title,
                  ),
                );
                app.scheduleSync();
                notice(
                  missing.length === 1
                    ? "1 Zutat hinzugefügt."
                    : `${missing.length} Zutaten hinzugefügt.`,
                  { label: "Liste öffnen", run: () => app.go("#/einkauf") },
                );
              },
              { symbol: "cart" },
            ),
          ]
        : h("p", { class: "alles-da" }, icon("check"), "Alles da"),
    );
  await show();
  return [
    app.backBar("#/planen", "Planen"),
    h(
      "div",
      { class: "editor" },
      h("h1", {}, "Vorrat"),
      soon,
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Zutaten"),
        h(
          "div",
          { class: "eintragen" },
          input,
          button("Eintragen", add, { kind: "haupt" }),
        ),
        items,
        quick,
        h(
          "p",
          { class: "hinweis" },
          "Ein Datum brauchst du nur bei dem, was schnell verdirbt. Gekauftes kannst du auf der Einkaufsliste mit einem Tippen übernehmen.",
        ),
      ),
      cooked,
      h("h2", {}, "Das kannst du kochen"),
      status,
      results,
      h(
        "p",
        { class: "hinweis" },
        `${basics} zählen immer als vorhanden. Mengen werden nicht verglichen.`,
      ),
    ),
  ];
}
