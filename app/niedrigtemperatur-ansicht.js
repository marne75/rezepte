import { h, icon } from "./dom.js";
import { formatMinutes } from "./modell.js";
import {
  coreColumns,
  coreRows,
  forSensitive,
  groups,
  holdTables,
  limits,
  rowNotes,
  safety,
  safetyLabels,
  sources,
  thicknesses,
} from "./niedrigtemperatur.js";

const degrees = (bath) => `${bath.join(" bis ")} °C`;
const time = (minutes) => minutes.map(formatMinutes).join(" bis ");
const sourceNumber = (key) => Object.keys(sources).indexOf(key) + 1;
const cite = (key) =>
  h(
    "span",
    { class: "beleg", title: sources[key].name },
    `Quelle ${sourceNumber(key)}`,
  );
const badge = (level) =>
  level &&
  h(
    "span",
    { class: `stufe ist-${level}` },
    icon(level === "erreichbar" ? "check" : "warning"),
    safetyLabels[level],
  );

const choice = { group: groups[0].name, sensitive: false };

function valueRow(kind, item) {
  const notes = rowNotes(kind, item);
  return h(
    "li",
    {},
    h(
      "div",
      { class: "werttitel" },
      h("h3", {}, item.food),
      badge(safety(kind, item.bath)),
    ),
    h(
      "p",
      { class: "werte" },
      h("b", {}, degrees(item.bath)),
      h("b", {}, time(item.minutes)),
    ),
    h(
      "p",
      { class: "hinweis" },
      notes.length > 0 && notes.join(" ") + " ",
      cite(item.source),
    ),
  );
}

const table = (label, head, rows) =>
  h(
    "div",
    {
      class: "tabelle",
      tabindex: "0",
      role: "region",
      "aria-label": label,
    },
    h(
      "table",
      {},
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          head.map((cell) => h("th", { scope: "col" }, cell)),
        ),
      ),
      h(
        "tbody",
        {},
        rows.map(([first, ...cells]) =>
          h(
            "tr",
            {},
            h("th", { scope: "row" }, first),
            cells.map((cell) => h("td", {}, cell)),
          ),
        ),
      ),
    ),
  );

export function lowTemperatureView(app) {
  const chips = h("div", {
    class: "chips",
    role: "group",
    "aria-label": "Was möchtest du garen?",
  });
  const values = h("div", { class: "gartabelle" });
  const sensitive = h("input", {
    type: "checkbox",
    checked: choice.sensitive,
    onchange: () => {
      choice.sensitive = sensitive.checked;
      show();
    },
  });
  function show() {
    chips.replaceChildren(
      ...groups.map(({ name }) =>
        h(
          "button",
          {
            type: "button",
            "aria-pressed": String(name === choice.group),
            onclick: () => {
              choice.group = name;
              show();
              chips.querySelector("[aria-pressed=true]").focus();
            },
          },
          name,
        ),
      ),
    );
    const { kind, rows } = groups.find(({ name }) => name === choice.group);
    const shown = rows.filter(
      (item) => !choice.sensitive || forSensitive(kind, item),
    );
    const part = (title, items) =>
      items.length > 0 && [
        h("h2", {}, title),
        h(
          "ul",
          {},
          items.map((item) => valueRow(kind, item)),
        ),
      ];
    values.replaceChildren(
      ...[
        part(
          "Aus Frankreich",
          shown.filter((item) => item.source !== "bosch"),
        ),
        part(
          "Zum Vergleich: Bosch",
          shown.filter((item) => item.source === "bosch"),
        ),
        !shown.length &&
          h(
            "p",
            { class: "status" },
            "In dieser Gruppe erreicht kein Wert 72 °C. Gare hier besser klassisch durch und miss die Kerntemperatur.",
          ),
        kind === "fish" &&
          h(
            "p",
            { class: "status" },
            "Gegen Fischwürmer hilft bei diesen Temperaturen nur Einfrieren: 7 Tage bei −18 °C im Haushaltsgerät. ",
            cite("ministry"),
          ),
      ]
        .flat()
        .filter(Boolean),
    );
  }
  show();
  return [
    app.backBar(),
    h(
      "div",
      { class: "editor sanft" },
      h("h1", {}, "Sanft garen"),
      h(
        "p",
        { class: "vorspann" },
        "Temperaturen und Zeiten fürs Wasserbad, vor allem von französischen Kochseiten. Sie liegen oft unter dem, was Behörden empfehlen. Deshalb steht an jedem Wert, wie er dazu passt.",
      ),
      h(
        "section",
        { class: "block sicherheit" },
        h("h2", {}, "Was die Behörden sagen"),
        h(
          "p",
          {},
          `Das deutsche Bundesinstitut für Risikobewertung rät Küchen, die empfindliche Menschen versorgen: ${limits.safeCore} °C im Kern für 2 Minuten. Beim Niedrigtemperaturgaren sollen es mindestens ${limits.lowestCore} °C sein, dann aber länger. `,
          cite("bfr"),
          " Die französische Behörde nennt 70 °C im Kern, vor allem für Schwein, Geflügel und Hackfleisch. ",
          cite("anses"),
          ` Manche Keime sterben erst ab etwa ${limits.raw} °C. `,
          cite("ansesLow"),
        ),
        h(
          "ul",
          { class: "legende" },
          [
            [
              "roh",
              "Viele Keime überleben. Nur ganz frisch, sofort essen, auf eigenes Risiko.",
            ],
            [
              "darunter",
              "Unter der amtlichen Empfehlung. Nichts für empfindliche Menschen.",
            ],
            ["dauer", "Kann reichen, wenn der Kern lange genug heiß bleibt."],
            ["erreichbar", "Der Kern kann 72 °C erreichen. Miss nach."],
          ].map(([level, text]) =>
            h("li", {}, badge(level), h("span", {}, text)),
          ),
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
              "Schwangere, kleine Kinder, Ältere oder Menschen mit schwacher Abwehr. Zeigt nur Werte ab 72 °C.",
            ),
          ),
        ),
      ),
      chips,
      values,
      h(
        "section",
        { class: "block" },
        h("h2", {}, "So geht es im Cookit"),
        h(
          "ol",
          { class: "anleitung" },
          [
            "Das Gargut gut gekühlt in einen hitzefesten Vakuumierbeutel für Sous-vide geben und luftdicht verschweißen. Normale Plastikbeutel sind nicht geeignet.",
            "Den Beutel in den Topf legen und mit etwa 2 Litern Wasser ganz bedecken. Nicht über die Markierung füllen.",
            "Am Cookit unter „Automatikprogramme“ das Programm „Sous-vide“ wählen und die Temperatur einstellen. Es geht von 40 bis 95 °C in ganzen Graden.",
            "Deckel schließen, Messbecher einsetzen, starten.",
            "Fleisch und Fisch danach kurz und sehr heiß anbraten. Sofort essen, nicht aufheben und nicht wieder erwärmen.",
          ].map((text) => h("li", {}, text)),
        ),
        h("p", { class: "hinweis" }, cite("bosch")),
      ),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Dicke entscheidet über die Zeit"),
        h(
          "p",
          {},
          "So lange muss das kalte Stück insgesamt ins Wasserbad, bis Listerien nach dieser Quelle so gut wie abgetötet sind. Das ersetzt die amtliche Empfehlung nicht. ",
          cite("baldwin"),
        ),
        holdTables.map(({ name, rows }) => [
          h("h3", {}, name),
          table(
            `${name}: Dauer nach Dicke`,
            ["Wasserbad", ...thicknesses.map((mm) => `${mm / 10} cm`)],
            rows.map(([bath, minutes]) => [
              `${bath} °C`,
              ...minutes.map(formatMinutes),
            ]),
          ),
        ]),
        h(
          "p",
          { class: "hinweis" },
          "Halbe Grade der Quelle sind auf ganze aufgerundet, weil der Cookit nur ganze Grade kennt. Bei Geflügel fehlen die Werte unter 65 °C, weil Bosch sie ausschließt.",
        ),
      ),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Kerntemperaturen für Ofen und Pfanne"),
        h(
          "p",
          {},
          "Französische Garstufen in °C, gemessen an der dicksten Stelle. ",
          cite("bloc"),
        ),
        table(
          "Kerntemperaturen",
          ["Fleisch", ...coreColumns],
          coreRows.map(([name, cells]) => [
            name,
            ...cells.map((value) => (value === null ? "–" : String(value))),
          ]),
        ),
        h(
          "p",
          { class: "hinweis" },
          "Alles unter 72 °C liegt unter der amtlichen Empfehlung für 2 Minuten. Hackfleisch immer durchgaren.",
        ),
      ),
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
                ? h(
                    "a",
                    { href: link, target: "_blank", rel: "noopener" },
                    name,
                  )
                : name,
              ` (${country})`,
            ),
          ),
        ),
        h(
          "p",
          { class: "hinweis" },
          "Abgerufen am 28.12.2026. Die Zeiten der Kochseiten sind Richtwerte und wurden nicht im Cookit ausprobiert.",
        ),
      ),
    ),
  ];
}
