import { h, icon } from "./dom.js";
import { explain, sourceOf } from "./erklaerungen.js";
import { sourceLinks } from "./quellen.js";

// Aufklappbare Erklärung unter einem Schritt, oder null.
export function explanation(step) {
  const found = explain(step);
  if (!found.length) return null;
  const line = (title, text, sources, plain) =>
    text &&
    h(
      "p",
      {},
      h("b", {}, title),
      " ",
      text,
      " ",
      sources.length > 0
        ? sourceLinks(sources.map(sourceOf))
        : plain && h("span", { class: "beleg" }, plain),
    );
  return h(
    "details",
    { class: "warum" },
    h("summary", {}, icon("help"), "Warum, und woran erkenne ich es?"),
    found.map((item) => [
      found.length > 1 && h("p", { class: "thema" }, item.name),
      line("Warum?", item.why, item.sources),
      line(
        "Woran erkenne ich es?",
        item.sign,
        item.signSources,
        !item.own && "Küchenerfahrung, ohne eigene Quelle",
      ),
    ]),
  );
}
