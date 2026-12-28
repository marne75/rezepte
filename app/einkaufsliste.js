import { button, dialog, h, icon, iconButton, notice } from "./dom.js";
import { addItems, changeItem, visibleItems } from "./einkauf.js";
import { availableNames, stockList } from "./bestand.js";
import { scaleAmount } from "./mengen.js";
import { parseIngredient } from "./modell.js";
import { inPantry } from "./vorrat.js";
import { addToStock } from "./vorratsansicht.js";

export async function shoppingView(app) {
  const list = h("div", { class: "einkauf" });
  const clear = button("Erledigte entfernen", async () => {
    const before = await app.store.list();
    const done = visibleItems(before.items).filter((item) => item.done);
    await mark(done, { gone: true });
    notice(
      `${done.length} ${done.length === 1 ? "Eintrag" : "Einträge"} entfernt.`,
      { label: "Rückgängig", run: () => mark(done, { gone: false }) },
    );
  });
  const keep = button(
    "Gekauftes in den Vorrat",
    async () => {
      const { items } = await app.store.list();
      const done = visibleItems(items).filter((item) => item.done);
      await addToStock(
        app,
        done.map(({ text }) => parseIngredient(text)),
      );
      await mark(done, { gone: true });
      notice("In den Vorrat übernommen. Trage dort ein Datum ein, wo nötig.", {
        label: "Vorrat öffnen",
        run: () => app.go("#/vorrat"),
      });
    },
    { symbol: "pot" },
  );
  async function mark(items, changes) {
    await app.store.changeList((current) =>
      items.reduce((all, { id }) => changeItem(all, id, changes), current),
    );
    app.scheduleSync();
    await show();
  }
  async function show() {
    const items = visibleItems((await app.store.list()).items);
    clear.hidden = !items.some((item) => item.done);
    keep.hidden = clear.hidden;
    const rows = [];
    let group = null;
    for (const item of items) {
      const name = item.done ? "Erledigt" : item.from || "Selbst eingetragen";
      if (name !== group) {
        group = name;
        rows.push(h("h2", {}, name));
      }
      rows.push(
        h(
          "div",
          { class: "einkaufszeile" },
          h(
            "label",
            { class: "haken" },
            h("input", {
              type: "checkbox",
              checked: item.done,
              onchange: () => mark([item], { done: !item.done }),
            }),
            h("span", {}, item.text),
          ),
          iconButton(`${item.text} entfernen`, "close", async () => {
            await mark([item], { gone: true });
            notice(`${item.text} entfernt.`, {
              label: "Rückgängig",
              run: () => mark([item], { gone: false }),
            });
          }),
        ),
      );
    }
    list.replaceChildren(
      ...(rows.length
        ? rows
        : [
            h(
              "p",
              { class: "hinweis" },
              "Die Liste ist leer. Trage etwas ein oder tippe in einem Rezept auf „Auf die Einkaufsliste“.",
            ),
          ]),
    );
  }
  const input = h("input", {
    placeholder: "Zum Beispiel 500 g Mehl",
    "aria-label": "Neuer Eintrag",
    maxlength: "300",
    enterkeyhint: "done",
    onkeydown: (event) => {
      if (event.key === "Enter" && !event.isComposing) add();
    },
  });
  async function add() {
    const text = input.value.trim();
    if (!text) return input.focus();
    input.value = "";
    await app.store.changeList((items) => addItems(items, [text]));
    app.scheduleSync();
    await show();
    input.focus();
  }
  await show();
  return [
    h(
      "div",
      { class: "editor" },
      h("h1", {}, "Einkaufsliste"),
      h(
        "section",
        { class: "block" },
        h(
          "div",
          { class: "eintragen" },
          input,
          button("Eintragen", add, { kind: "haupt" }),
        ),
        list,
        h("div", { class: "knopfreihe" }, keep, clear),
      ),
    ),
  ];
}

export async function addToListDialog(app, recipe, factor) {
  const pantry = availableNames((await app.store.list(stockList)).items);
  const texts = await dialog("Auf die Einkaufsliste", (close) => {
    const rows = recipe.ingredients.map((item) => {
      const text = [scaleAmount(item.amount, factor), item.name]
        .filter(Boolean)
        .join(" ");
      const owned = item.name && inPantry(item.name, pantry);
      const box = h("input", { type: "checkbox", checked: !owned });
      return {
        text,
        box,
        row: h(
          "label",
          { class: "haken" },
          box,
          h(
            "span",
            {},
            text,
            owned && h("small", {}, "Steht in deinem Vorrat"),
          ),
        ),
      };
    });
    return [
      h("p", {}, "Nimm den Haken weg bei allem, was du schon zu Hause hast."),
      h(
        "div",
        { class: "auswahl" },
        rows.map(({ row }) => row),
      ),
      h(
        "div",
        { class: "knopfreihe" },
        button("Abbrechen", () => close()),
        button(
          "Hinzufügen",
          () =>
            close(
              rows.filter(({ box }) => box.checked).map(({ text }) => text),
            ),
          { kind: "haupt" },
        ),
      ),
    ];
  });
  if (!texts?.length) return;
  await app.store.changeList((items) => addItems(items, texts, recipe.title));
  app.scheduleSync();
  notice(
    `${texts.length} ${texts.length === 1 ? "Zutat" : "Zutaten"} hinzugefügt.`,
    { label: "Liste öffnen", run: () => app.go("#/einkauf") },
  );
}
