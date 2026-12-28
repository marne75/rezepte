import { h, icon } from "./dom.js";
import { compare, variantsOf } from "./vergleich.js";

// Zuletzt gewähltes Gegenüber je Rezept, nur für diese Sitzung.
const chosen = new Map();

export const variantsPanel = (recipe, recipes) => {
  const variants = variantsOf(recipe, recipes);
  return (
    variants.length > 0 &&
    h(
      "section",
      { class: "varianten" },
      h("h2", {}, "Varianten"),
      h(
        "ul",
        {},
        variants.map((other) =>
          h("li", {}, h("a", { href: `#/rezept/${other.id}` }, other.title)),
        ),
      ),
      h(
        "a",
        { class: "knopf", href: `#/vergleich/${recipe.id}` },
        icon("compare"),
        "Nebeneinander vergleichen",
      ),
    )
  );
};

export async function compareView(app, id) {
  const recipes = await app.recipes();
  const recipe = recipes.find((item) => item.id === id);
  if (!recipe) return null;
  const variants = variantsOf(recipe, recipes);
  const others = recipes.filter(
    (item) => item !== recipe && !variants.includes(item),
  );
  const table = h("div", { class: "vergleichstabelle" });
  const back = app.backBar(`#/rezept/${id}`, "Zum Rezept");
  if (!variants.length && !others.length)
    return [
      back,
      h(
        "div",
        { class: "editor" },
        h("h1", {}, "Vergleichen"),
        h(
          "p",
          { class: "status" },
          "Dafür brauchst du mindestens zwei Rezepte.",
        ),
      ),
    ];
  const options = (items) =>
    items.map((item) => h("option", { value: item.id }, item.title));
  const known = recipes.some((item) => item.id === chosen.get(id));
  const select = h(
    "select",
    {
      "aria-label": "Vergleichen mit",
      value: known ? chosen.get(id) : (variants[0] ?? others[0]).id,
      onchange: () => {
        chosen.set(id, select.value);
        show();
      },
    },
    variants.length > 0 &&
      h("optgroup", { label: "Varianten" }, options(variants)),
    others.length > 0 &&
      h("optgroup", { label: "Andere Rezepte" }, options(others)),
  );
  function show() {
    const other = recipes.find((item) => item.id === select.value);
    const parts = compare(recipe, other);
    const equal = parts.flatMap(({ rows }) => rows).filter(({ same }) => same);
    const cell = (value, label) =>
      h(
        "td",
        { class: "umbruch", "data-rezept": label },
        value || h("span", { class: "hinweis" }, "nichts eingetragen"),
      );
    table.replaceChildren(
      h(
        "table",
        {},
        h(
          "caption",
          { class: "unsichtbar" },
          `${recipe.title} und ${other.title} im Vergleich`,
        ),
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col" }, recipe.title),
            h("th", { scope: "col" }, other.title),
          ),
        ),
        parts
          .map(({ title, rows }) => ({
            title,
            rows: rows.filter(({ same }) => !same),
          }))
          .filter(({ rows }) => rows.length)
          .map(({ title, rows }) =>
            h(
              "tbody",
              {},
              h(
                "tr",
                {},
                h(
                  "th",
                  { colspan: "2", scope: "rowgroup", class: "teil" },
                  title,
                ),
              ),
              rows.map(({ label, a, b }) => [
                h(
                  "tr",
                  { class: "zeilenname" },
                  h("th", { colspan: "2" }, label),
                ),
                h("tr", {}, cell(a, recipe.title), cell(b, other.title)),
              ]),
            ),
          ),
      ),
      equal.length > 0
        ? h(
            "details",
            { class: "gleich" },
            h(
              "summary",
              {},
              `${equal.length} ${equal.length === 1 ? "Angabe ist" : "Angaben sind"} gleich`,
            ),
            h(
              "ul",
              {},
              equal.map(({ label, a }) =>
                h("li", {}, h("b", {}, label), ": ", a),
              ),
            ),
          )
        : "",
    );
  }
  show();
  return [
    back,
    h(
      "div",
      { class: "editor vergleich-seite" },
      h("h1", {}, "Vergleichen"),
      h(
        "p",
        { class: "vorspann" },
        "Hier steht nur, was sich unterscheidet. Bewertungen und Notizen kommen aus deinem Kochtagebuch.",
      ),
      h(
        "label",
        { class: "feld" },
        h("span", { class: "feldname" }, `„${recipe.title}“ vergleichen mit`),
        select,
      ),
      table,
    ),
  ];
}
