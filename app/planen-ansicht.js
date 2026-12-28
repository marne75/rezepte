// „Planen“: Menüs und Woche auf einer Seite.
import { button, dialog, h, icon } from "./dom.js";
import { createMenu, menuDialog, menuLists } from "./menue-ansicht.js";
import { linkList } from "./quellen.js";
import { pickRecipe, planDialog, weekPart } from "./wochenansicht.js";

const option = (close, value, symbol, title, text) =>
  h(
    "button",
    { type: "button", class: "wahl", onclick: () => close(value) },
    icon(symbol),
    h("span", {}, h("b", {}, title), h("small", {}, text)),
  );
const cancel = (close) =>
  h(
    "div",
    { class: "knopfreihe" },
    button("Abbrechen", () => close()),
  );

async function startPlanning(app, recipes) {
  const choice = await dialog("Was möchtest du planen?", (close) => [
    option(close, "tag", "calendar", "Ein Rezept", "Für einen bestimmten Tag"),
    option(
      close,
      "menue",
      "plate",
      "Ein Menü",
      "Mehrere Gerichte zu einer Essenszeit, mit Zeitplan und Einkaufsliste",
    ),
    option(
      close,
      "kochtag",
      "pot",
      "Einen Kochtag",
      "Mehrere Gerichte vorkochen und Portionen aufheben",
    ),
    cancel(close),
  ]);
  if (choice === "menue") await createMenu(app);
  if (choice === "kochtag") await createMenu(app, null, "Kochtag");
  if (choice !== "tag") return;
  const recipe = await pickRecipe(recipes, "Welches Rezept?");
  if (recipe && (await planDialog(app, recipe, recipe.servings)))
    await app.render({ keepScroll: true });
}

export async function planView(app) {
  const recipes = await app.recipes();
  const { coming, past } = await menuLists(app);
  return h(
    "div",
    { class: "editor" },
    h(
      "div",
      { class: "blockkopf" },
      h("h1", {}, "Planen"),
      recipes.length > 0 &&
        button("Etwas planen", () => startPlanning(app, recipes), {
          kind: "haupt",
          symbol: "plus",
        }),
    ),
    h("h2", { class: "unsichtbar" }, "Wochenplan"),
    await weekPart(app),
    coming && [h("h2", {}, "Geplante Menüs"), coming],
    h("h2", {}, "Zu Hause"),
    linkList([
      [
        "#/vorrat",
        "cart",
        "Vorrat",
        "Was du da hast, was bald weg muss und was du daraus kochen kannst",
      ],
      [
        "#/vorkochen",
        "pot",
        "Vorkochen",
        "Portionen aufheben, wiederfinden und sicher aufwärmen",
      ],
    ]),
    past && h("details", {}, h("summary", {}, "Vergangene Menüs"), past),
  );
}

// Aus dem Rezept heraus: für einen Tag oder in ein Menü.
export async function scheduleDialog(app, recipe, servings) {
  const choice = await dialog("Einplanen", (close) => {
    return [
      option(
        close,
        "tag",
        "calendar",
        "In den Wochenplan",
        "Nur dieses Rezept, an einem Tag",
      ),
      option(
        close,
        "menue",
        "plate",
        "In ein Menü",
        "Mit anderen Gerichten, Essenszeit und Zeitplan",
      ),
      cancel(close),
    ];
  });
  if (choice === "tag") await planDialog(app, recipe, servings);
  if (choice === "menue") await menuDialog(app, recipe);
}
