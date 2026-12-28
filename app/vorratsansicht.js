import { button, h, icon, iconButton, notice } from "./dom.js";
import { addItems } from "./einkauf.js";
import {
  basics,
  commonIngredients,
  cookable,
  ingredientKey,
  splitPantry,
} from "./vorrat.js";

export async function pantryView(app) {
  const recipes = await app.recipes();
  let pantry = (await app.store.value("vorrat")) ?? [];
  const common = commonIngredients(recipes);
  const chosen = h("ul", { class: "vorratsliste", "aria-label": "Vorhanden" });
  const quick = h("div", { class: "schnellwahl" });
  const results = h("div", { class: "treffer" });
  const status = h("p", { class: "anzahl", role: "status" });
  const input = h("input", {
    placeholder: "Zum Beispiel Eier, Tomaten",
    "aria-label": "Vorhandene Zutat",
    maxlength: "300",
    autocapitalize: "sentences",
    enterkeyhint: "done",
    onkeydown: (event) => {
      if (event.key === "Enter" && !event.isComposing) add();
    },
  });
  const known = (name) =>
    pantry.some((item) => ingredientKey(item) === ingredientKey(name));
  async function change(next) {
    pantry = next.slice(0, 100);
    await app.store.setValue("vorrat", pantry);
    show();
  }
  async function add() {
    const names = splitPantry(input.value).filter((name) => !known(name));
    input.value = "";
    input.focus();
    if (names.length) await change([...pantry, ...new Set(names)]);
  }
  function show() {
    chosen.replaceChildren(
      ...pantry.map((name) =>
        h(
          "li",
          {},
          h("span", {}, name),
          iconButton(`${name} entfernen`, "close", async () => {
            await change(pantry.filter((item) => item !== name));
            input.focus({ preventScroll: true });
          }),
        ),
      ),
    );
    const open = common.filter((name) => !known(name));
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
                    onclick: () => change([...pantry, name]),
                  },
                  icon("plus"),
                  name,
                ),
              ),
            ),
          ]
        : []),
    );
    const found = pantry.length ? cookable(recipes, pantry) : [];
    const ready = found.filter((item) => !item.missing.length).length;
    status.textContent = !recipes.length
      ? "Deine Sammlung ist noch leer. Lege zuerst ein Rezept an."
      : !pantry.length
        ? "Trage ein, was du da hast. Die passenden Rezepte erscheinen hier."
        : !found.length
          ? "Keines deiner Rezepte braucht diese Zutaten."
          : ready
            ? `${ready} ${ready === 1 ? "Rezept kannst" : "Rezepte kannst"} du sofort kochen.`
            : "Für diese Rezepte fehlt nur noch etwas.";
    results.replaceChildren(...found.slice(0, 30).map(result));
  }
  const result = ({ recipe, missing }) =>
    h(
      "article",
      { class: missing.length ? "" : "komplett" },
      h("h2", {}, h("a", { href: `#/rezept/${recipe.id}` }, recipe.title)),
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
                await app.store.changeList((items) =>
                  addItems(
                    items,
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
  show();
  return [
    app.backBar("#/planen", "Planen"),
    h(
      "div",
      { class: "editor" },
      h("h1", {}, "Was kann ich kochen?"),
      h(
        "section",
        { class: "block" },
        h(
          "div",
          { class: "eintragen" },
          input,
          button("Eintragen", add, { kind: "haupt" }),
        ),
        chosen,
        quick,
        h(
          "p",
          { class: "hinweis" },
          `${basics} zählen immer als vorhanden. Mengen werden nicht verglichen.`,
        ),
      ),
      status,
      results,
    ),
  ];
}
