// Gemeinsame Bausteine der Nachschlageseiten: Belegnummer und Quellenliste.
import { h, icon } from "./dom.js";

export const citer = (sources) => (key) =>
  h(
    "span",
    { class: "beleg", title: sources[key].name },
    `Quelle ${Object.keys(sources).indexOf(key) + 1}`,
  );

// Große Einträge zu Unterseiten: [Adresse, Symbol, Name, Erklärung].
export const linkList = (pages) =>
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
  );

// Kurze Quellenangabe mit Namen, für einzelne Erklärungen.
export const sourceLinks = (list) =>
  h(
    "span",
    { class: "beleg" },
    list.length === 1 ? "Quelle: " : "Quellen: ",
    list.map(({ name, link }, index) => [
      index > 0 && "; ",
      link
        ? h("a", { href: link, target: "_blank", rel: "noopener" }, name)
        : name,
    ]),
  );

export const sourcesBlock = (sources, note) =>
  h(
    "section",
    { class: "block" },
    h("h2", {}, "Quellen"),
    h(
      "ol",
      { class: "quellen" },
      Object.values(sources).map(({ name, country, link }) =>
        h(
          "li",
          {},
          link
            ? h("a", { href: link, target: "_blank", rel: "noopener" }, name)
            : name,
          ` (${country})`,
        ),
      ),
    ),
    h("p", { class: "hinweis" }, note),
  );
