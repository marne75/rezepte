// Küchenwissen: Übersicht der Nachschlageseiten, dazu Pannenhilfe, Ersatz
// und Techniken.
import { pick } from "./belege.js";
import { button, chipRow, field, h, icon, notice } from "./dom.js";
import { findHelp, mishaps, swaps } from "./pannen.js";
import { citer, sourceLinks, sourcesBlock } from "./quellen.js";
import {
  readGrams,
  saltFor,
  techniqueGroups,
  techniqueRecipe,
  techniques,
} from "./techniken.js";

export function knowledgeView(app) {
  const pages = [
    [
      "#/lernen",
      "star",
      "Lernrezepte",
      "Fünf kleine Versuche, die zeigen, was beim Kochen passiert",
    ],
    [
      "#/versuche",
      "compare",
      "Versuche",
      "Einen Wert ändern, Ergebnisse festhalten und vergleichen",
    ],
    [
      "#/gar-assistent",
      "thermometer",
      "Gar-Assistent",
      "Fleisch, Dicke und Garstufe wählen, Temperatur und Dauer bekommen",
    ],
    [
      "#/sanft-garen",
      "pot",
      "Sanft garen",
      "Tabellen zur Niedrigtemperatur aus Frankreich, eingeordnet nach Behörden und Bosch",
    ],
    [
      "#/texturen",
      "drop",
      "Gele, Schäume, Perlen",
      "Molekularküche mit Mengenrechner",
    ],
    [
      "#/techniken",
      "flask",
      "Techniken",
      "Emulgieren, Fermentieren und Schmoren, mit Begründung",
    ],
    [
      "#/pannen",
      "help",
      "Pannenhilfe und Ersatz",
      "Was tun, wenn etwas schiefgeht oder eine Zutat fehlt",
    ],
  ];
  return [
    h(
      "div",
      { class: "editor" },
      h("h1", {}, "Küchenwissen"),
      h(
        "p",
        { class: "vorspann" },
        "Zum Nachschlagen und Verstehen. Bei allen Werten steht, woher sie kommen.",
      ),
      h(
        "ul",
        { class: "wissensliste" },
        pages.map(([href, symbol, title, text]) =>
          h(
            "li",
            {},
            h(
              "a",
              { href },
              icon(symbol),
              h("span", {}, h("b", {}, title), h("small", {}, text)),
              icon("next"),
            ),
          ),
        ),
      ),
    ),
  ];
}

const backToKnowledge = (app) => app.backBar("#/wissen", "Küchenwissen");

// ---------- Pannenhilfe und Ersatz ----------
const kinds = { "Etwas geht schief": mishaps, "Etwas fehlt": swaps };
const help = { kind: Object.keys(kinds)[0], query: "" };

export function helpView(app) {
  const results = h("div", { class: "hilfen", "aria-live": "polite" });
  const entry = (item) =>
    h(
      "details",
      { class: "block hilfe" },
      h("summary", {}, item.title),
      item.steps
        ? h(
            item.steps.length > 1 ? "ol" : "ul",
            { class: item.steps.length > 1 ? "anleitung" : "punkte" },
            item.steps.map((text) => h("li", {}, text)),
          )
        : h(
            "ul",
            { class: "punkte" },
            item.options.map((text) => h("li", {}, text)),
          ),
      h(
        "p",
        {},
        h("b", {}, item.why ? "Warum? " : "Was sich ändert: "),
        item.why ?? item.changes,
      ),
      item.link && h("p", {}, h("a", { href: item.link[0] }, item.link[1])),
      sourceLinks(Object.values(pick(item.sources))),
    );
  function show() {
    // Beim Suchen beide Bereiche zeigen, sonst sucht man im falschen.
    const lists = help.query.trim() ? Object.values(kinds) : [kinds[help.kind]];
    const found = findHelp(lists.flat(), help.query);
    results.replaceChildren(
      ...(found.length
        ? found.map(entry)
        : [
            h(
              "p",
              { class: "status" },
              "Dazu steht hier noch nichts. Versuche ein anderes Wort, zum Beispiel „Soße“.",
            ),
          ]),
    );
    chips.hidden = Boolean(help.query.trim());
  }
  const chips = chipRow("Bereich", Object.keys(kinds), help.kind, (name) => {
    help.kind = name;
    show();
  });
  show();
  return [
    backToKnowledge(app),
    h(
      "div",
      { class: "editor sanft" },
      h("h1", {}, "Pannenhilfe und Ersatz"),
      h(
        "label",
        { class: "suche" },
        icon("search"),
        h("input", {
          type: "search",
          placeholder: "Zum Beispiel Mayonnaise, Ei, zu salzig",
          "aria-label": "Panne oder Zutat suchen",
          value: help.query,
          oninput: (event) => {
            help.query = event.target.value;
            show();
          },
        }),
      ),
      chips,
      results,
    ),
  ];
}

// ---------- Techniken ----------
const choice = { group: techniqueGroups[0], grams: "1000" };

// Anleitung mit Begründung je Schritt, auch für die Lernrezepte.
export function techniqueCard(app, technique, cite, title = technique.name) {
  const list = h("ul", { class: "dosis" });
  const line = ([amount, name]) =>
    h("li", {}, h("b", {}, amount || "etwas"), h("span", {}, name));
  const problem = h("p", { class: "fehler", role: "alert" });
  function showAmounts() {
    if (!technique.salt)
      return list.replaceChildren(...technique.ingredients.map(line));
    const grams = readGrams(choice.grams);
    problem.textContent =
      grams === null ? "Gib eine Menge von 100 bis 10000 g ein." : "";
    list.replaceChildren(
      ...(grams === null
        ? []
        : [
            line([`${grams.toLocaleString("de-DE")} g`, "Gemüse"]),
            line([
              `${saltFor(grams).toLocaleString("de-DE")} g`,
              "Salz, das sind 2 %",
            ]),
          ]),
    );
  }
  showAmounts();
  return h(
    "article",
    { class: "block" },
    h("h2", {}, title),
    h("p", {}, technique.about),
    technique.salt && [
      h(
        "div",
        { class: "mengenfeld" },
        field(
          "Geputztes Gemüse in g",
          h("input", {
            type: "text",
            inputmode: "decimal",
            value: choice.grams,
            oninput: (event) => {
              choice.grams = event.target.value;
              showAmounts();
            },
          }),
        ),
      ),
      problem,
    ],
    list,
    h(
      "ol",
      { class: "anleitung" },
      technique.steps.map(({ title, text, why, sign }) =>
        h(
          "li",
          {},
          title && h("h3", {}, title),
          h("p", {}, text),
          h("p", { class: "hinweis" }, h("b", {}, "Warum? "), why),
          sign &&
            h(
              "p",
              { class: "hinweis" },
              h("b", {}, "Woran erkenne ich es? "),
              sign,
            ),
        ),
      ),
    ),
    h(
      "div",
      { class: `pruefung ${technique.bosch.full ? "" : "ist-hinweis"}` },
      h(
        "h3",
        {},
        icon(technique.bosch.full ? "check" : "warning"),
        technique.bosch.full
          ? "Von Bosch belegt"
          : "Nicht vollständig von Bosch belegt",
      ),
      h("p", {}, technique.bosch.text),
    ),
    technique.hints.length > 0 &&
      h(
        "ul",
        { class: "punkte" },
        technique.hints.map((text) => h("li", {}, text)),
      ),
    h(
      "p",
      {},
      technique.sources.map((key) => [cite(key), " "]),
    ),
    button(
      "Als Rezept anlegen",
      async () => {
        const grams = readGrams(choice.grams);
        if (technique.salt && grams === null) return;
        const recipe = techniqueRecipe(technique, grams ?? undefined);
        await app.store.save(recipe);
        app.scheduleSync();
        app.go(`#/rezept/${recipe.id}`);
        notice("Als Rezept angelegt. Du kannst es frei ändern.");
      },
      { symbol: "plus" },
    ),
  );
}

export function techniqueView(app) {
  const cards = h("div", { class: "texturen" });
  const sources = pick(techniques.flatMap((item) => item.sources));
  const cite = citer(sources);
  const show = () =>
    cards.replaceChildren(
      ...techniques
        .filter(({ group }) => group === choice.group)
        .map((technique) => techniqueCard(app, technique, cite)),
    );
  show();
  return [
    backToKnowledge(app),
    h(
      "div",
      { class: "editor sanft" },
      h("h1", {}, "Techniken"),
      h(
        "p",
        { class: "vorspann" },
        "Drei Handgriffe, die viele Gerichte tragen. Bei jedem Schritt steht, warum er nötig ist und woran du siehst, dass er gelungen ist.",
      ),
      chipRow("Technik", techniqueGroups, choice.group, (name) => {
        choice.group = name;
        show();
      }),
      cards,
      sourcesBlock(
        sources,
        "Abgerufen am 28.12.2026. Nichts davon wurde im Cookit ausprobiert.",
      ),
    ),
  ];
}
