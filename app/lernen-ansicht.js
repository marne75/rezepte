// Lernrezepte: Übersicht und einzelne Lektion mit Versuchsreihe.
import { pick } from "./belege.js";
import { button, h, icon } from "./dom.js";
import { lessons } from "./lernrezepte.js";
import { citer, sourcesBlock } from "./quellen.js";
import { startSeries } from "./versuche-ansicht.js";
import { techniqueCard } from "./wissen-ansicht.js";

export function lessonView(app, id) {
  const lesson = lessons.find((item) => item.id === id);
  if (!lesson)
    return [
      app.backBar("#/wissen", "Küchenwissen"),
      h(
        "div",
        { class: "editor" },
        h("h1", {}, "Lernrezepte"),
        h(
          "p",
          { class: "vorspann" },
          "Fünf kleine Versuche, leicht zu schwer. Bei jedem siehst du, was passiert und warum.",
        ),
        h(
          "ol",
          { class: "wissensliste" },
          lessons.map(({ id: key, name, short }, index) =>
            h(
              "li",
              {},
              h(
                "a",
                { href: `#/lernen/${key}` },
                h("b", { class: "nummer" }, String(index + 1)),
                h("span", {}, h("b", {}, name), h("small", {}, short)),
                icon("next"),
              ),
            ),
          ),
        ),
      ),
    ];
  const sources = pick(lesson.sources);
  const { factor, unit, values, same, question } = lesson.experiment;
  const next = lessons[lessons.indexOf(lesson) + 1];
  return [
    app.backBar("#/lernen", "Lernrezepte"),
    h(
      "div",
      { class: "editor sanft" },
      h("h1", {}, lesson.name),
      h(
        "p",
        { class: "vorspann" },
        h("b", {}, "Das lernst du: "),
        lesson.learn,
      ),
      techniqueCard(app, lesson, citer(sources), "Zutaten und Schritte"),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Jetzt probierst du es aus"),
        h("p", {}, question),
        h(
          "p",
          {},
          h("b", {}, "Du änderst nur: "),
          `${factor}, zum Beispiel ${values.join(", ")} ${unit}`,
        ),
        h("p", {}, h("b", {}, "Das bleibt gleich: "), same),
        button(
          "Versuchsreihe anlegen",
          () =>
            startSeries(app, {
              title: lesson.name,
              factor,
              unit,
              same,
              question,
              planned: values,
            }),
          { kind: "haupt", symbol: "flask" },
        ),
      ),
      sourcesBlock(
        sources,
        "Abgerufen am 28.12.2026. Nichts davon wurde im Cookit ausprobiert.",
      ),
      next &&
        h(
          "a",
          { class: "knopf", href: `#/lernen/${next.id}` },
          `Weiter: ${next.name}`,
        ),
    ),
  ];
}
