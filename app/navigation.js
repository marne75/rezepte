// Die feste Leiste: am Handy unten, am Notebook oben. Beim Kochen und
// Bearbeiten fehlt sie, damit niemand aus Versehen herausspringt.
import { h, icon } from "./dom.js";
import { visibleItems } from "./einkauf.js";

const entries = [
  ["#/", "plate", "Rezepte", ["", "rezept", "vergleich"]],
  [
    "#/planen",
    "calendar",
    "Planen",
    ["planen", "woche", "menue", "vorrat", "vorkochen"],
  ],
  ["#/einkauf", "cart", "Einkaufen", ["einkauf"]],
  [
    "#/wissen",
    "book",
    "Wissen",
    [
      "wissen",
      "lernen",
      "versuche",
      "pannen",
      "techniken",
      "gar-assistent",
      "sanft-garen",
      "texturen",
    ],
  ],
];
const without = ["kochen", "neu", "bearbeiten", "einlesen"];

export function createNavigation(store) {
  const count = h("span", { class: "zahl", hidden: true });
  const links = entries.map(([href, symbol, label, pages]) => ({
    pages,
    link: h(
      "a",
      { href },
      h("span", { class: "zeichen" }, icon(symbol)),
      h("span", {}, label),
    ),
  }));
  links[2].link.firstChild.append(count);
  const bar = h(
    "nav",
    { class: "hauptleiste", "aria-label": "Hauptbereiche" },
    links.map(({ link }) => link),
  );

  return {
    bar,
    show(page = "") {
      const hidden = without.includes(page);
      bar.hidden = hidden;
      document.body.classList.toggle("mit-leiste", !hidden);
      for (const { link, pages } of links)
        if (pages.includes(page)) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    },
    async recount() {
      const open = visibleItems((await store.list()).items).filter(
        (item) => !item.done,
      ).length;
      count.hidden = !open;
      count.replaceChildren(
        String(open),
        h("span", { class: "unsichtbar" }, " offen"),
      );
    },
  };
}
