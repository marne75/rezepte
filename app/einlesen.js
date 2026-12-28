// Ansicht „Rezept einlesen“. Das Ergebnis landet als Entwurf im Editor.
import { button, confirmDialog, field, h, icon, notice } from "./dom.js";
import {
  aiPrompt,
  bookmarklet,
  isOnlyLink,
  readImport,
} from "./einlesen-text.js";

const hints = {
  ki: "Eingelesen, aber noch nicht gespeichert. Vergleiche Mengen und Cookit-Werte mit dem Original, eine KI kann sich irren.",
  webseite:
    "Eingelesen, aber noch nicht gespeichert. Prüfe das Rezept und ergänze die Cookit-Einstellungen.",
  text: "Eingelesen, aber noch nicht gespeichert. Prüfe, ob Zutaten und Schritte richtig getrennt sind.",
  vermutet:
    "Eingelesen, aber noch nicht gespeichert. Im Text fehlten Überschriften, deshalb hat die App Zutaten und Schritte an den Mengen erkannt. Prüfe beides. Der ganze Text steht zum Vergleich unten in den Notizen.",
  unklar:
    "Zutaten und Zubereitung waren nicht klar zu trennen. Der ganze Text steht unten in den Notizen.",
};

export async function importView(app, payload) {
  const input = h("textarea", {
    rows: "8",
    value: payload,
    placeholder: "Rezepttext oder Antwort der KI hier einfügen",
  });
  const error = h("p", { class: "fehler", role: "alert" });
  // Kein Fehler, nur der nächste Schritt.
  const tip = h("p", { class: "status", role: "status" });
  const linkField = h("input", {
    type: "url",
    inputmode: "url",
    placeholder: "https://…",
    value: isOnlyLink(payload) ? payload.trim() : "",
  });
  if (isOnlyLink(payload)) input.value = "";

  async function read() {
    error.textContent = "";
    tip.textContent = "";
    const text = input.value.trim();
    if (!text) {
      error.textContent = "Füge zuerst den Rezepttext ein.";
      return input.focus();
    }
    if (isOnlyLink(text)) {
      linkField.value = text;
      input.value = "";
      tip.textContent =
        "Den Link habe ich unten eingetragen. Die App darf fremde Seiten nicht selbst öffnen, eine KI kann das. Tippe dafür auf „Auftrag kopieren“.";
      return copyButton.scrollIntoView({ block: "center" });
    }
    let result;
    try {
      result = readImport(text);
    } catch (problem) {
      console.error(problem);
      error.textContent = "Dieser Text lässt sich nicht lesen.";
      return;
    }
    const waiting = await app.store.value("entwurf:neu");
    if (
      waiting &&
      !(await confirmDialog(
        "Angefangenes Rezept ersetzen?",
        `Du hast noch ein ungespeichertes neues Rezept${waiting.recipe.title ? ` („${waiting.recipe.title}“)` : ""}. Es geht dabei verloren.`,
        "Ersetzen",
        { kind: "gefahr" },
      ))
    )
      return;
    await app.store.setValue("entwurf:neu", {
      recipe: result.recipe,
      rev: null,
      hint: hints[result.kind],
    });
    location.replace("#/neu");
  }

  async function copyPrompt() {
    const link = linkField.value.trim();
    const prompt = aiPrompt(isOnlyLink(link) ? link : "");
    try {
      await navigator.clipboard.writeText(prompt);
      notice("Auftrag kopiert. Füge ihn jetzt in deine KI ein.");
    } catch {
      input.value = prompt;
      input.select();
      notice("Kopieren ging nicht. Der Auftrag steht jetzt im Textfeld.");
    }
  }

  const copyButton = button("Auftrag kopieren", copyPrompt, { symbol: "copy" });

  // Geteilter Text mit klarem Aufbau geht direkt in den Entwurf.
  if (payload && !isOnlyLink(payload)) {
    try {
      if (readImport(payload).kind !== "unklar") setTimeout(read);
    } catch {
      // Bleibt im Textfeld stehen.
    }
  }

  const appUrl = location.origin + location.pathname;
  const mark = h(
    "a",
    {
      class: "knopf",
      href: bookmarklet(appUrl),
      onclick: (event) => {
        event.preventDefault();
        notice(
          "Zieh den Knopf in die Lesezeichenleiste, statt ihn zu klicken.",
        );
      },
    },
    "In Rezeptwerkstatt übernehmen",
  );

  return [
    h(
      "nav",
      { class: "leiste" },
      h("a", { class: "zurueck", href: "#/" }, icon("back"), "Alle Rezepte"),
    ),
    h(
      "div",
      { class: "editor" },
      h("h1", {}, "Rezept einlesen"),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Text einfügen"),
        h(
          "p",
          {},
          "Markiere auf einer Rezeptseite alles, kopiere es und füge es hier ein. Die App sucht Zutaten und Zubereitung selbst heraus.",
        ),
        field("Rezepttext", input),
        error,
        button("Einlesen", read, { kind: "haupt", symbol: "check" }),
      ),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Vom Foto oder Link, mit einer KI"),
        h(
          "p",
          {},
          "Das geht mit jeder KI, die Bilder versteht, zum Beispiel Claude oder Gemini. Sie schlägt auch die Cookit-Einstellungen vor.",
        ),
        tip,
        field("Link zum Rezept, falls du kein Foto hast", linkField),
        h(
          "ol",
          { class: "anleitung" },
          h("li", {}, "Kopiere den Auftrag."),
          h(
            "li",
            {},
            "Füge ihn in die KI ein und hänge das Foto an, wenn du eins hast.",
          ),
          h("li", {}, "Kopiere ihre Antwort und füge sie oben als Text ein."),
        ),
        copyButton,
      ),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Schneller vom Handy"),
        h(
          "p",
          {},
          "Ist die App installiert, markiere den Rezepttext im Browser und wähle „Teilen“ und dann „Rezepte“.",
        ),
      ),
      h(
        "section",
        { class: "block nur-breit" },
        h("h2", {}, "Ein Klick am Notebook"),
        h(
          "p",
          {},
          "Zieh diesen Knopf einmal in die Lesezeichenleiste. Klicke ihn später auf einer Rezeptseite an, dann öffnet sich hier das fertig eingelesene Rezept.",
        ),
        mark,
      ),
    ),
  ];
}
