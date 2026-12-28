// Kochtagebuch: Sterne, Datum und Notiz nach dem Kochen. Bleibt privat.
import { button, dialog, field, h, icon, iconButton, notice } from "./dom.js";
import { averageStars, newId, sortedDiary } from "./modell.js";
import { dayOf, formatDay } from "./wochenplan.js";

export const starText = (value) =>
  value.toLocaleString("de-DE", { maximumFractionDigits: 1 });
export const stars = (count) =>
  h(
    "span",
    { class: "sterne", role: "img", "aria-label": `${count} von 5 Sternen` },
    [1, 2, 3, 4, 5].map((value) => {
      const star = icon("star");
      if (value <= count) star.classList.add("voll");
      return star;
    }),
  );

export function starPicker(selected) {
  const choice = { stars: selected };
  const node = h(
    "fieldset",
    { class: "sternwahl" },
    h("legend", { class: "feldname" }, "Wie war es?"),
    [1, 2, 3, 4, 5].map((value) =>
      h(
        "label",
        {},
        h("input", {
          type: "radio",
          name: "sterne",
          checked: value === selected,
          "aria-label": value === 1 ? "1 Stern" : `${value} Sterne`,
          onchange: () => {
            choice.stars = value;
            paint();
          },
        }),
        icon("star"),
      ),
    ),
  );
  const paint = () =>
    node
      .querySelectorAll(".icon")
      .forEach((star, index) =>
        star.classList.toggle("voll", index < (choice.stars ?? 0)),
      );
  paint();
  return { node, choice };
}

// Liefert true, wenn gespeichert wurde.
export async function diaryDialog(app, recipeId, entry = null) {
  const { node, choice } = starPicker(entry?.stars ?? null);
  const date = h("input", {
    type: "date",
    value: entry?.date ?? dayOf(),
    max: dayOf(),
  });
  const note = h("textarea", {
    rows: "3",
    maxlength: "2000",
    placeholder: "Zum Beispiel: nächstes Mal Stufe 5",
    value: entry?.note ?? "",
  });
  const error = h("p", { class: "fehler", role: "alert" });
  const result = await dialog(
    entry ? "Eintrag ändern" : "Ins Kochtagebuch",
    (close) => [
      node,
      field("Notiz fürs nächste Mal", note),
      field("Gekocht am", date),
      error,
      h(
        "div",
        { class: "knopfreihe" },
        entry && button("Löschen", () => close("loeschen"), { kind: "gefahr" }),
        button(entry ? "Abbrechen" : "Überspringen", () => close()),
        button(
          "Speichern",
          () => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value))
              return (error.textContent = "Wähle bitte ein Datum.");
            close({
              id: entry?.id ?? newId(),
              date: date.value,
              stars: choice.stars,
              note: note.value.trim(),
            });
          },
          { kind: "haupt" },
        ),
      ),
    ],
  );
  if (!result) return false;
  const write = async (change) => {
    const current = await app.store.get(recipeId);
    if (!current) return;
    await app.store.save({
      ...current.recipe,
      diary: change(current.recipe.diary ?? []),
    });
    app.scheduleSync();
  };
  if (result === "loeschen") {
    await write((diary) => diary.filter((item) => item.id !== entry.id));
    notice("Eintrag gelöscht.", {
      label: "Rückgängig",
      run: async () => {
        await write((diary) => [...diary, entry]);
        app.render({ keepScroll: true });
      },
    });
    return true;
  }
  await write((diary) =>
    diary.some((item) => item.id === result.id)
      ? diary.map((item) => (item.id === result.id ? result : item))
      : [...diary, result],
  );
  return true;
}

export function diaryPanel(app, recipe) {
  const entries = sortedDiary(recipe);
  const average = averageStars(recipe);
  const open = async (entry) => {
    if (await diaryDialog(app, recipe.id, entry))
      app.render({ keepScroll: true });
  };
  return h(
    "section",
    { class: "tagebuch" },
    h(
      "div",
      { class: "blockkopf" },
      h("h2", {}, "Kochtagebuch"),
      button("Eintragen", () => open(null), { symbol: "plus" }),
    ),
    h(
      "p",
      { class: "hinweis" },
      entries.length
        ? [
            `${entries.length}-mal gekocht`,
            average !== null && `im Schnitt ${starText(average)} Sterne`,
          ]
            .filter(Boolean)
            .join(", ") + ". Nur für dich."
        : "Halte nach dem Kochen fest, wie es war und was du beim nächsten Mal ändern möchtest. Nur für dich.",
    ),
    entries.length > 0 &&
      h(
        "ul",
        {},
        entries.map((entry) =>
          h(
            "li",
            {},
            h(
              "div",
              {},
              h(
                "p",
                { class: "tagebuchkopf" },
                formatDay(entry.date, {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }),
                entry.stars !== null && stars(entry.stars),
              ),
              entry.note && h("p", { class: "umbruch" }, entry.note),
            ),
            iconButton("Eintrag ändern", "edit", () => open(entry)),
          ),
        ),
      ),
  );
}

export function lastNote(recipe) {
  const entry = sortedDiary(recipe).find((item) => item.note);
  return (
    entry &&
    h(
      "p",
      { class: "status umbruch" },
      h("b", {}, "Deine letzte Notiz: "),
      entry.note,
    )
  );
}
