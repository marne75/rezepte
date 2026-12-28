import { button, chipRow, h, icon, notice } from "./dom.js";
import { adviceRecipe, advise, meats, plainValues } from "./gar-assistent.js";
import { formatMinutes } from "./modell.js";
import {
  forSensitive,
  limits,
  rowNotes,
  safetyLabels,
  sources,
  thicknesses,
} from "./niedrigtemperatur.js";
import { citer, sourcesBlock } from "./quellen.js";

const cite = citer(sources);
const thick = (mm) => `${mm / 10} cm`;
const choice = { meat: "Rind", level: "Rosa", mm: 30, sensitive: false };

export function assistantView(app) {
  const box = h("div", { class: "texturen" });

  function noTable(meat) {
    if (!meat.group)
      return h(
        "section",
        { class: "block" },
        h("h2", {}, "Hier hilft Schmoren"),
        h(
          "p",
          {},
          "Schulter, Wade oder Backe brauchen im Wasserbad oft 12 bis 24 Stunden. Der Cookit läuft höchstens knapp 12 Stunden am Stück. Bosch selbst gart Pulled Pork, 1 kg je Stück, bei 85 °C in 480 bis 510 Minuten. ",
          cite("csv"),
          " ",
          cite("bosch"),
        ),
        h(
          "p",
          {},
          h("a", { href: "#/techniken" }, "So geht Schmoren, mit Begründung"),
        ),
      );
    const rows = plainValues(meat).filter(
      (item) => !choice.sensitive || forSensitive(meat.kind, item),
    );
    return h(
      "section",
      { class: "block" },
      h("h2", {}, "Keine belegte Zeit nach Dicke"),
      h(
        "p",
        {},
        `Für ${meat.name} nennt keine der Quellen, wie lange welche Dicke braucht. Ich rate hier nicht.`,
        rows.length > 0 &&
          " Diese Einzelwerte gibt es, ohne Umrechnung auf dein Stück:",
      ),
      rows.length > 0
        ? h(
            "ul",
            { class: "dosis" },
            rows.map((item) =>
              h(
                "li",
                {},
                h("b", {}, `${item.bath.join(" bis ")} °C`),
                h(
                  "span",
                  {},
                  `${item.food}, ${item.minutes.map(formatMinutes).join(" bis ")}. `,
                  rowNotes(meat.kind, item).join(" "),
                  " ",
                  cite(item.source),
                ),
              ),
            ),
          )
        : h(
            "p",
            { class: "status" },
            `Für empfindliche Menschen passt keiner davon. Gare klassisch, bis der Kern ${limits.safeCore} °C hat, und halte das 2 Minuten.`,
          ),
      h(
        "p",
        {},
        h("a", { href: "#/sanft-garen" }, "Zur Tabelle „Sanft garen“"),
      ),
    );
  }

  function result(meat, level) {
    const advice = advise(meat, choice.mm, level);
    const safe = advice.level;
    return h(
      "section",
      { class: "block ergebnis" },
      h(
        "h2",
        {},
        `${meat.name}, ${thick(choice.mm)}, ${level.name.toLowerCase()}`,
      ),
      h(
        "dl",
        {},
        h(
          "div",
          {},
          h("dt", {}, "Wasserbad"),
          h("dd", {}, `${advice.bath} °C`),
        ),
        h(
          "div",
          {},
          h("dt", {}, "Mindestens"),
          h("dd", {}, formatMinutes(advice.minutes)),
        ),
      ),
      h(
        "p",
        {},
        h(
          "span",
          { class: `stufe ist-${safe}` },
          icon(safe === "erreichbar" ? "check" : "warning"),
          safetyLabels[safe],
        ),
      ),
      h("h3", {}, "Warum diese Temperatur?"),
      h(
        "p",
        {},
        "Sie bestimmt, wie fest und wie rosa das Fleisch wird. Heißer als das Bad wird es nie, ein paar Minuten mehr schaden also nicht. ",
        level.note && `${level.note} `,
        level.sources.map((key) => [cite(key), " "]),
      ),
      h("h3", {}, "Warum so lange?"),
      h(
        "p",
        {},
        `Die Wärme braucht Zeit bis in die Mitte. Die Dauer gilt ab dem Einlegen aus dem Kühlschrank, bis Listerien auch in der Mitte so gut wie abgetötet sind. Ein dickeres Stück braucht deutlich länger. `,
        cite("baldwin"),
      ),
      h(
        "p",
        { class: "achtung" },
        icon("warning"),
        h(
          "span",
          {},
          advice.sensitive
            ? `Für empfindliche Menschen muss der Kern ${limits.safeCore} °C erreichen und 2 Minuten halten. Bei ${advice.bath} °C im Bad ist das möglich. Miss nach. `
            : `Nichts für Schwangere, kleine Kinder, Ältere und Menschen mit schwacher Abwehr. Amtlich empfohlen sind ${limits.safeCore} °C im Kern für 2 Minuten${advice.bath < limits.lowestCore ? `, beim Niedrigtemperaturgaren mindestens ${limits.lowestCore} °C` : ""}. `,
          cite("bfr"),
          " Danach sofort essen, nicht aufheben. ",
          cite("bosch"),
        ),
      ),
      button(
        "Als Rezept anlegen",
        async () => {
          const recipe = adviceRecipe(meat, choice.mm, level);
          await app.store.save(recipe);
          app.scheduleSync();
          app.go(`#/rezept/${recipe.id}`);
          notice("Als Rezept angelegt. Du kannst es auch in ein Menü nehmen.");
        },
        { symbol: "plus", kind: "haupt" },
      ),
      h(
        "p",
        { class: "hinweis" },
        "Die Temperatur stellst du am Cookit von Hand im Programm „Sous-vide“ ein.",
      ),
    );
  }

  function show() {
    const meat = meats.find(({ name }) => name === choice.meat);
    const levels = (meat.levels ?? []).filter(
      ({ bath }) => !choice.sensitive || bath >= limits.safeCore,
    );
    const level = levels.find(({ name }) => name === choice.level) ?? levels[0];
    box.replaceChildren(
      ...[
        meat.levels &&
          h(
            "section",
            { class: "block" },
            h("h2", {}, "Wie dick ist es?"),
            chipRow(
              "Dicke",
              thicknesses.map(thick),
              thick(choice.mm),
              (name) => {
                choice.mm = thicknesses.find((mm) => thick(mm) === name);
                showResult(meat, level);
              },
              "auspraegung",
            ),
            h(
              "p",
              { class: "hinweis" },
              "Miss die dickste Stelle. Liegt sie dazwischen, nimm den größeren Wert. Für mehr als 5 cm habe ich keine Werte.",
            ),
            levels.length > 0 && [
              h("h2", {}, "Wie möchtest du es?"),
              chipRow(
                "Garstufe",
                levels.map(({ name }) => name),
                level.name,
                (name) => {
                  choice.level = name;
                  showResult(
                    meat,
                    levels.find((item) => item.name === name),
                  );
                },
                "auspraegung",
              ),
            ],
          ),
        !meat.levels && noTable(meat),
        meat.levels &&
          !levels.length &&
          h(
            "p",
            { class: "status" },
            `Für empfindliche Menschen gibt es hier keine belegte Wasserbad-Zeit. Gare klassisch, bis der Kern ${limits.safeCore} °C hat, und halte das 2 Minuten.`,
          ),
        level && answer,
      ].filter(Boolean),
    );
    if (level) showResult(meat, level);
  }
  const answer = h("div", { "aria-live": "polite" });
  const showResult = (meat, level) => {
    // Beim Wechsel der Dicke gilt die zuletzt gewählte Garstufe.
    const current =
      meat.levels.find(({ name }) => name === choice.level) ?? level;
    const allowed = !choice.sensitive || current.bath >= limits.safeCore;
    answer.replaceChildren(result(meat, allowed ? current : level));
  };
  const sensitive = h("input", {
    type: "checkbox",
    checked: choice.sensitive,
    onchange: () => {
      choice.sensitive = sensitive.checked;
      show();
    },
  });
  show();
  return [
    app.backBar("#/wissen", "Küchenwissen"),
    h(
      "div",
      { class: "editor sanft" },
      h("h1", {}, "Gar-Assistent"),
      h(
        "p",
        { class: "vorspann" },
        "Sag, was du hast und wie du es magst. Du bekommst Temperatur und Dauer fürs Sous-vide im Cookit, und warum das so ist.",
      ),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Was möchtest du garen?"),
        chipRow(
          "Fleisch oder Fisch",
          meats.map(({ name }) => name),
          choice.meat,
          (name) => {
            choice.meat = name;
            show();
          },
          "auspraegung",
        ),
        h(
          "label",
          { class: "haken" },
          sensitive,
          h(
            "span",
            {},
            "Es essen empfindliche Menschen mit",
            h(
              "small",
              {},
              "Schwangere, kleine Kinder, Ältere oder Menschen mit schwacher Abwehr",
            ),
          ),
        ),
      ),
      box,
      sourcesBlock(
        sources,
        "Abgerufen am 28.12.2026. Die Zeiten wurden nicht im Cookit ausprobiert.",
      ),
    ),
  ];
}
