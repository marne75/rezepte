// „Planen“: Menüs und Woche auf einer Seite.
import { button, dialog, h, icon } from "./dom.js";
import { createMenu, menuDialog, menuLists } from "./menue-ansicht.js";
import { storeDialog } from "./vorkochen-ansicht.js";
import { planDialog, weekPart } from "./wochenansicht.js";

export async function planView(app) {
  const { coming, past } = await menuLists(app);
  return h(
    "div",
    { class: "editor" },
    h("h1", {}, "Planen"),
    h(
      "div",
      { class: "knopfreihe" },
      button("Neues Menü", () => createMenu(app), {
        kind: "haupt",
        symbol: "plus",
      }),
      button("Vorrat", () => app.go("#/vorrat"), { symbol: "pot" }),
      button("Vorkochen", () => app.go("#/vorkochen"), { symbol: "copy" }),
    ),
    coming
      ? [h("h2", {}, "Geplante Menüs"), coming]
      : h(
          "p",
          { class: "hinweis" },
          "In einem Menü stellst du mehrere Gerichte zusammen und sagst, wann ihr essen wollt. Die App rechnet zurück, wann du womit anfängst, und schreibt die Einkaufsliste.",
        ),
    h("h2", {}, "Wochenplan"),
    await weekPart(app),
    past && h("details", {}, h("summary", {}, "Vergangene Menüs"), past),
  );
}

// Aus dem Rezept heraus: für einen Tag oder in ein Menü.
export async function scheduleDialog(app, recipe, servings) {
  const choice = await dialog("Einplanen", (close) => {
    const option = (value, symbol, title, text) =>
      h(
        "button",
        { type: "button", class: "wahl", onclick: () => close(value) },
        icon(symbol),
        h("span", {}, h("b", {}, title), h("small", {}, text)),
      );
    return [
      option(
        "tag",
        "calendar",
        "In den Wochenplan",
        "Nur dieses Rezept, an einem Tag",
      ),
      option(
        "menue",
        "plate",
        "In ein Menü",
        "Mit anderen Gerichten, Essenszeit und Zeitplan",
      ),
      option(
        "vorrat",
        "pot",
        "Portionen einlagern",
        "Schon gekocht: mit Datum in Kühlschrank oder Gefrierfach",
      ),
      h(
        "div",
        { class: "knopfreihe" },
        button("Abbrechen", () => close()),
      ),
    ];
  });
  if (choice === "tag") await planDialog(app, recipe, servings);
  if (choice === "menue") await menuDialog(app, recipe);
  if (choice === "vorrat") await storeDialog(app, recipe);
}
