import { button, field, h, icon, notice } from "./dom.js";
import { citer, sourcesBlock } from "./quellen.js";
import { amountFor, groups, readMl, sources, toRecipe } from "./texturen.js";

const cite = citer(sources);
const choice = { group: groups[0].name, ml: "250", variants: {} };

export function textureView(app) {
  const chips = h("div", {
    class: "chips",
    role: "group",
    "aria-label": "Was möchtest du machen?",
  });
  const cards = h("div", { class: "texturen" });
  const problem = h("p", { class: "fehler", role: "alert" });
  const amount = h("input", {
    type: "text",
    inputmode: "decimal",
    value: choice.ml,
    oninput: () => {
      choice.ml = amount.value;
      problem.textContent =
        readMl(choice.ml) === null
          ? "Gib eine Menge von 10 bis 3000 ml ein."
          : "";
      showCards();
    },
  });

  const line = (value, name, source) =>
    h(
      "li",
      {},
      h("b", {}, value),
      h("span", {}, name, " ", source && cite(source)),
    );

  function card(technique) {
    const ml = readMl(choice.ml);
    const { variants = [], id } = technique;
    const variant = variants[choice.variants[id] ?? 0];
    return h(
      "article",
      { class: "block" },
      h("h2", {}, technique.name),
      h(
        "p",
        {},
        technique.about,
        " ",
        technique.aboutSource && cite(technique.aboutSource),
      ),
      variants.length > 1 &&
        h(
          "div",
          {
            class: "auspraegung",
            role: "group",
            "aria-label": `${technique.name}: Festigkeit`,
          },
          variants.map(({ name }, index) =>
            h(
              "button",
              {
                type: "button",
                "aria-pressed": String(variants[index] === variant),
                onclick: () => {
                  choice.variants[id] = index;
                  showCards();
                  cards
                    .querySelector(`[data-technik=${id}] [aria-pressed=true]`)
                    .focus();
                },
              },
              name,
            ),
          ),
        ),
      technique.device &&
        h(
          "ul",
          { class: "dosis geraetewerte" },
          technique.device.map((text) => h("li", {}, text)),
        ),
      variant &&
        (ml === null
          ? h("p", { class: "hinweis" }, "Trage oben eine Menge ein.")
          : [
              h(
                "ul",
                { class: "dosis", "aria-live": "polite" },
                line(`${ml.toLocaleString("de-DE")} ml`, technique.example),
                variant.doses.map((item) =>
                  line(amountFor(item, ml), item.name, item.source),
                ),
              ),
              variant.bath && [
                h("h3", {}, "Für das Bad"),
                h(
                  "ul",
                  { class: "dosis" },
                  line(`${variant.bath.water} ml`, "Wasser"),
                  line(
                    `${variant.bath.grams.toLocaleString("de-DE")} g`,
                    variant.bath.name,
                    variant.bath.source,
                  ),
                ),
              ],
            ]),
      h(
        "ol",
        { class: "anleitung" },
        technique.steps.map((text) => h("li", {}, text)),
      ),
      h("p", {}, cite(technique.stepSource)),
      technique.hints.length > 0 &&
        h(
          "p",
          { class: "achtung" },
          icon("warning"),
          h(
            "span",
            {},
            technique.hints.join(" "),
            " ",
            technique.hintSource && cite(technique.hintSource),
          ),
        ),
      technique.cookit &&
        h(
          "p",
          { class: "hinweis" },
          h("b", {}, "Im Cookit: "),
          technique.cookit,
        ),
      variant &&
        ml !== null &&
        button(
          "Als Rezept anlegen",
          async () => {
            const recipe = toRecipe(technique, variant, ml);
            await app.store.save(recipe);
            app.scheduleSync();
            app.go(`#/rezept/${recipe.id}`);
            notice("Als Rezept angelegt. Du kannst es frei ändern.");
          },
          { symbol: "plus" },
        ),
    );
  }
  function showCards() {
    const { techniques } = groups.find(({ name }) => name === choice.group);
    cards.replaceChildren(
      ...techniques.map((technique) => {
        const node = card(technique);
        node.dataset.technik = technique.id;
        return node;
      }),
    );
  }
  function showChips() {
    chips.replaceChildren(
      ...groups.map(({ name }) =>
        h(
          "button",
          {
            type: "button",
            "aria-pressed": String(name === choice.group),
            onclick: () => {
              choice.group = name;
              showChips();
              showCards();
              chips.querySelector("[aria-pressed=true]").focus();
            },
          },
          name,
        ),
      ),
    );
  }
  if (readMl(choice.ml) === null) choice.ml = amount.value = "250";
  showChips();
  showCards();
  return [
    app.backBar("#/wissen", "Küchenwissen"),
    h(
      "div",
      { class: "editor sanft" },
      h("h1", {}, "Gele, Schäume, Perlen"),
      h(
        "p",
        { class: "vorspann" },
        "Kleine Mengen, große Wirkung: Gib ein, wie viel Flüssigkeit du hast, und die App rechnet die Zutaten aus.",
      ),
      h(
        "section",
        { class: "block" },
        h(
          "div",
          { class: "mengenfeld" },
          field("Deine Flüssigkeit in ml", amount),
        ),
        problem,
        h(
          "p",
          { class: "hinweis" },
          "Wiege mit einer Feinwaage, die Zehntelgramm zeigt. Die Waage im Cookit ist unter 5 g ungenau. ",
          cite("bosch"),
        ),
      ),
      chips,
      cards,
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Bevor du anfängst"),
        h(
          "ul",
          { class: "punkte" },
          h(
            "li",
            {},
            "Gib kleinen Kindern keine festen, elastischen Geleestücke. Sie lassen sich schlecht zerkauen und können im Hals stecken bleiben. ",
            cite("bfr"),
          ),
          h(
            "li",
            {},
            "Kaufe nur Pulver, das als Lebensmittel verkauft wird, und halte dich an die Packung, wenn sie etwas anderes sagt.",
          ),
          h(
            "li",
            {},
            "Iss Geliermittel nie trocken. Viel Agar-Agar wirkt abführend: mehr als 4 g am Tag bei 50 kg Körpergewicht. ",
            cite("rennes"),
          ),
          h(
            "li",
            {},
            "Flüssiger Stickstoff fehlt hier mit Absicht. Er ist zu Hause zu gefährlich.",
          ),
        ),
      ),
      sourcesBlock(
        sources,
        "Abgerufen am 28.12.2026. Die Mengen sind Richtwerte und wurden nicht im Cookit ausprobiert. Beginne mit einer kleinen Probe.",
      ),
    ),
  ];
}
