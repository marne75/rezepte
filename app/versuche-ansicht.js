// Versuchsreihen: anlegen, Ergebnisse festhalten, vergleichen.
import {
  button,
  confirmDialog,
  dialog,
  field,
  h,
  icon,
  iconButton,
  notice,
} from "./dom.js";
import { changeItem } from "./einkauf.js";
import { newId } from "./modell.js";
import { starPicker, starText, stars } from "./tagebuch.js";
import {
  bestOf,
  nextValue,
  openValues,
  results,
  runsOf,
  seriesList,
  trialList,
} from "./versuche.js";
import { dayOf, formatDay } from "./wochenplan.js";

const read = async (app) => (await app.store.list(trialList)).items;
const change = async (app, update) => {
  await app.store.changeList(update, trialList);
  app.scheduleSync();
};
const withUnit = (value, unit) => [value, unit].filter(Boolean).join(" ");

export async function startSeries(app, series) {
  const id = newId();
  await change(app, (all) => ({
    ...all,
    [id]: {
      art: "reihe",
      title: "",
      factor: "",
      unit: "",
      same: "",
      question: "",
      planned: [],
      recipeId: "",
      ...series,
      at: Date.now(),
      gone: false,
    },
  }));
  app.go(`#/versuche/${id}`);
}

export async function seriesDialog(app, series = {}) {
  const input = (key, props) =>
    h("input", { value: series[key] ?? "", ...props });
  const title = input("title", {
    maxlength: "200",
    placeholder: "Zum Beispiel Tomatensuppe",
  });
  const factor = input("factor", {
    maxlength: "80",
    placeholder: "Zum Beispiel Garzeit",
  });
  const unit = input("unit", {
    maxlength: "40",
    placeholder: "Zum Beispiel Minuten",
  });
  const planned = h("input", {
    value: (series.planned ?? []).join("; "),
    maxlength: "300",
    placeholder: "Zum Beispiel 20; 25; 30",
  });
  const same = h("textarea", {
    rows: "2",
    maxlength: "1000",
    value: series.same ?? "",
    placeholder: "Menge, Werkzeug, Stufe …",
  });
  const question = h("input", {
    value: series.question ?? "",
    maxlength: "500",
    placeholder: "Zum Beispiel: Wann schmeckt sie am besten?",
  });
  const error = h("p", { class: "fehler", role: "alert" });
  return dialog(
    series.factor ? "Reihe ändern" : "Neue Versuchsreihe",
    (close) => [
      field("Worum geht es?", title),
      h(
        "div",
        { class: "raster" },
        field("Was änderst du?", factor),
        field("Einheit", unit),
      ),
      field(
        "Welche Werte willst du probieren?",
        planned,
        "Mit Strichpunkt trennen. Du kannst später andere eintragen.",
      ),
      field("Was bleibt gleich?", same),
      field("Was willst du herausfinden?", question),
      error,
      h(
        "div",
        { class: "knopfreihe" },
        button("Abbrechen", () => close()),
        button(
          "Speichern",
          () => {
            if (!title.value.trim() || !factor.value.trim())
              return (error.textContent =
                "Trage ein, worum es geht und was du änderst.");
            close({
              title: title.value.trim(),
              factor: factor.value.trim(),
              unit: unit.value.trim(),
              same: same.value.trim(),
              question: question.value.trim(),
              planned: planned.value
                .split(";")
                .map((value) => value.trim())
                .filter(Boolean)
                .slice(0, 20),
            });
          },
          { kind: "haupt" },
        ),
      ),
    ],
  );
}

function runDialog(series, run) {
  const { node, choice } = starPicker(run.stars ?? null);
  const value = h("input", { value: run.value ?? "", maxlength: "40" });
  const note = h("textarea", {
    rows: "3",
    maxlength: "2000",
    value: run.note ?? "",
    placeholder: "Was hast du gesehen, geschmeckt, gemessen?",
  });
  const date = h("input", {
    type: "date",
    value: run.date || dayOf(),
    max: dayOf(),
  });
  const error = h("p", { class: "fehler", role: "alert" });
  return dialog(run.id ? "Versuch ändern" : "Versuch eintragen", (close) => [
    field(withUnit(series.factor, series.unit && `(${series.unit})`), value),
    node,
    field("Beobachtung", note),
    field("Probiert am", date),
    error,
    h(
      "div",
      { class: "knopfreihe" },
      run.id && button("Löschen", () => close("loeschen"), { kind: "gefahr" }),
      button("Abbrechen", () => close()),
      button(
        "Speichern",
        () => {
          if (!value.value.trim())
            return (error.textContent = "Trage den Wert ein.");
          close({
            value: value.value.trim(),
            stars: choice.stars,
            note: note.value.trim(),
            date: date.value || dayOf(),
          });
        },
        { kind: "haupt" },
      ),
    ),
  ]);
}

const seriesLinks = (entries, list) =>
  h(
    "ul",
    { class: "wissensliste" },
    list.map((series) => {
      const runs = runsOf(entries, series.id);
      const [best] = bestOf(results(runs));
      return h(
        "li",
        {},
        h(
          "a",
          { href: `#/versuche/${series.id}` },
          icon("flask"),
          h(
            "span",
            {},
            h("b", {}, series.title),
            h(
              "small",
              {},
              [
                series.factor,
                `${runs.length} ${runs.length === 1 ? "Versuch" : "Versuche"}`,
                best && `am besten ${withUnit(best.value, series.unit)}`,
              ]
                .filter(Boolean)
                .join(" · "),
            ),
          ),
          icon("next"),
        ),
      );
    }),
  );

// Auf der Rezeptseite: Reihen zu diesem Rezept, oder null.
export async function trialsPanel(app, recipe) {
  const entries = await read(app);
  const own = seriesList(entries).filter(
    ({ recipeId }) => recipeId === recipe.id,
  );
  return own.length
    ? h(
        "section",
        { class: "tagebuch" },
        h("h2", {}, "Versuchsreihen"),
        seriesLinks(entries, own),
      )
    : null;
}
export async function newSeriesFor(app, recipe) {
  const values = await seriesDialog(app, { title: recipe?.title });
  if (values) await startSeries(app, { ...values, recipeId: recipe?.id ?? "" });
}

export async function trialsView(app, id) {
  if (id) return seriesView(app, id);
  const entries = await read(app);
  const list = seriesList(entries);
  return [
    app.backBar("#/wissen", "Küchenwissen"),
    h(
      "div",
      { class: "editor" },
      h("h1", {}, "Versuche"),
      h(
        "p",
        { class: "vorspann" },
        "Ändere immer nur eine Sache. So siehst du genau, was sie bewirkt.",
      ),
      h(
        "div",
        { class: "knopfreihe" },
        button("Neue Versuchsreihe", () => newSeriesFor(app), {
          kind: "haupt",
          symbol: "plus",
        }),
      ),
      list.length
        ? seriesLinks(entries, list)
        : h(
            "p",
            { class: "hinweis" },
            "Noch keine Reihe. Bei den ",
            h("a", { href: "#/lernen" }, "Lernrezepten"),
            " findest du fertige Vorschläge.",
          ),
    ),
  ];
}

async function seriesView(app, id) {
  const first = (await read(app))[id];
  if (!first || first.gone || first.art !== "reihe")
    return [
      app.backBar("#/versuche", "Versuche"),
      h(
        "section",
        { class: "leer" },
        h("h1", {}, "Diese Versuchsreihe gibt es nicht mehr"),
      ),
    ];
  const recipe =
    first.recipeId &&
    (await app.recipes()).find((item) => item.id === first.recipeId);
  const page = h("div", { class: "editor" });
  const update = async (key, changes) => {
    await change(app, (all) => changeItem(all, key, changes));
    await show();
  };
  async function record(run) {
    const series = (await read(app))[id];
    const values = await runDialog(series, run);
    if (!values) return;
    if (values === "loeschen") {
      await update(run.id, { gone: true });
      return notice("Versuch gelöscht.", {
        label: "Rückgängig",
        run: () => update(run.id, { gone: false }),
      });
    }
    if (run.id) return update(run.id, values);
    await change(app, (all) => ({
      ...all,
      [newId()]: {
        art: "versuch",
        series: id,
        ...values,
        at: Date.now(),
        gone: false,
      },
    }));
    await show();
  }
  async function show() {
    const entries = await read(app);
    const series = entries[id];
    const runs = runsOf(entries, id);
    const groups = results(runs);
    const best = bestOf(groups);
    const open = openValues(series, runs);
    const next = open.length ? null : nextValue(groups);
    const line = (label, text) =>
      text && h("p", {}, h("b", {}, `${label}: `), text);
    page.replaceChildren(
      ...[
        h("h1", {}, series.title),
        h(
          "section",
          { class: "block" },
          line(
            "Du änderst nur",
            withUnit(series.factor, series.unit && `(${series.unit})`),
          ),
          line("Das bleibt gleich", series.same),
          line("Deine Frage", series.question),
          recipe &&
            h(
              "p",
              {},
              h("b", {}, "Rezept: "),
              h("a", { href: `#/rezept/${recipe.id}` }, recipe.title),
            ),
          h(
            "div",
            { class: "knopfreihe" },
            button("Versuch eintragen", () => record({}), {
              kind: "haupt",
              symbol: "plus",
            }),
            button(
              "Ändern",
              async () => {
                const values = await seriesDialog(app, series);
                if (values) await update(id, values);
              },
              { symbol: "edit" },
            ),
          ),
        ),
        open.length > 0 &&
          h(
            "div",
            { class: "schnellwahl" },
            h("p", { class: "hinweis" }, "Noch offen, zum Eintragen antippen:"),
            h(
              "div",
              { class: "knopfreihe" },
              open.map((value) =>
                h(
                  "button",
                  {
                    type: "button",
                    class: "vorschlagswort",
                    onclick: () => record({ value }),
                  },
                  icon("plus"),
                  withUnit(value, series.unit),
                ),
              ),
            ),
          ),
        best.length > 0 &&
          h(
            "div",
            { class: "pruefung" },
            h(
              "h2",
              {},
              icon("star"),
              `Am besten: ${best.map(({ value }) => withUnit(value, series.unit)).join(" und ")}`,
            ),
            h(
              "p",
              {},
              `Im Schnitt ${starText(best[0].stars)} Sterne.`,
              next &&
                ` Willst du es genauer wissen, probiere als Nächstes ${withUnit(next, series.unit)}.`,
            ),
          ),
        h("h2", {}, "Ergebnisse"),
        groups.length
          ? h(
              "ul",
              { class: "versuchsliste" },
              groups.map((group) =>
                h(
                  "li",
                  { class: best.includes(group) ? "ist-beste" : "" },
                  h(
                    "h3",
                    {},
                    withUnit(group.value, series.unit),
                    group.runs.length > 1 &&
                      group.stars !== null &&
                      h(
                        "small",
                        {},
                        ` im Schnitt ${starText(group.stars)} Sterne`,
                      ),
                  ),
                  group.runs.map((run) =>
                    h(
                      "div",
                      { class: "versuch" },
                      h(
                        "div",
                        {},
                        run.stars !== null && stars(run.stars),
                        run.note && h("p", { class: "umbruch" }, run.note),
                        h(
                          "small",
                          {},
                          run.date &&
                            formatDay(run.date, {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            }),
                        ),
                      ),
                      iconButton(
                        `Versuch mit ${withUnit(run.value, series.unit)} ändern`,
                        "edit",
                        () => record(run),
                      ),
                    ),
                  ),
                ),
              ),
            )
          : h(
              "p",
              { class: "hinweis" },
              "Noch kein Versuch. Ab zwei bewerteten Werten zeigt die App, was dir am besten gelungen ist.",
            ),
        h(
          "div",
          { class: "knopfreihe" },
          button(
            "Reihe löschen",
            async () => {
              const yes = await confirmDialog(
                "Versuchsreihe löschen?",
                "Auch ihre Ergebnisse verschwinden aus der App.",
                "Löschen",
                { kind: "gefahr" },
              );
              if (!yes) return;
              await change(app, (all) => changeItem(all, id, { gone: true }));
              app.go("#/versuche");
            },
            { kind: "gefahr", symbol: "trash" },
          ),
        ),
      ].filter(Boolean),
    );
  }
  await show();
  return [app.backBar("#/versuche", "Versuche"), page];
}
