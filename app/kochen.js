// Kochansicht: ein Schritt pro Bildschirm. Weiter geht es nur über die beiden
// großen Knöpfe, nie durch Wischen, damit mit nassen Fingern nichts verrutscht.
import { button, h, icon, notice } from "./dom.js";
import { explanation } from "./erklaerungen-ansicht.js";
import { formatSeconds } from "./modell.js";
import { scaleAmount } from "./mengen.js";
import { stepIngredients } from "./schrittzutaten.js";
import { diaryDialog, lastNote } from "./tagebuch.js";
import { startTimer } from "./timer.js";

// Zeitangaben im Text, zum Beispiel „45 Minuten“ oder „20 bis 25 Min.“.
export function timesInText(text) {
  const found = [];
  const pattern =
    /(\d+)(?:\s*(?:-|–|bis)\s*\d+)?\s*(Std\.?|Stunden?|Min\.?|Minuten?|Sek\.?|Sekunden?)(?![\p{L}])/giu;
  for (const [, amount, unit] of text.matchAll(pattern)) {
    const factor = /^st/i.test(unit) ? 3600 : /^m/i.test(unit) ? 60 : 1;
    const seconds = Number(amount) * factor;
    if (seconds > 0 && seconds <= 43200 && !found.includes(seconds))
      found.push(seconds);
  }
  return found.slice(0, 3);
}

let wakeLock = null;
export async function keepAwake(on) {
  if (!on) {
    wakeLock?.release().catch(() => {});
    wakeLock = null;
    return;
  }
  if (wakeLock && !wakeLock.released) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
  } catch {
    wakeLock = null; // Akku niedrig oder nicht unterstützt
  }
}

export async function cookView(app, recipe, { factor, deviceStrip, store }) {
  if (!recipe.steps.length) return null;
  const key = `kochen:${recipe.id}`;
  const last = recipe.steps.length - 1;
  const saved = await app.store.value(key);
  // Nach einem Tag beginnt das Kochen wieder vorn.
  let index =
    saved && Date.now() - saved.at < 86400000 ? Math.min(saved.step, last) : 0;
  const box = h("div", { class: "kochschritt" });
  const needed = stepIngredients(recipe);
  const listed = (item) =>
    [scaleAmount(item.amount, factor), item.name].filter(Boolean).join(" ");

  // Kommt eine Zutat mehrmals vor, gilt die Menge für alle Schritte zusammen.
  function shared(also) {
    if (!also.length) return null;
    const before = also.filter((number) => number <= index);
    const steps = before.length ? before : also;
    const names = steps.length === 1 ? "Schritt" : "den Schritten";
    return h(
      "small",
      {},
      `Menge insgesamt, ${before.length ? "schon" : "auch"} in ${names} ${steps.join(", ")}`,
    );
  }
  function ingredientsHere() {
    const rows = needed.steps[index];
    const missing = index === 0 ? needed.missing : [];
    if (!rows.length && !missing.length) return null;
    return h(
      "section",
      { class: "schrittzutaten", "aria-label": "Zutaten für diesen Schritt" },
      rows.length > 0 &&
        h(
          "ul",
          {},
          rows.map(({ item, also }) =>
            h(
              "li",
              { class: also.some((number) => number <= index) && "schon-da" },
              item.amount && h("b", {}, scaleAmount(item.amount, factor)),
              h("span", {}, item.name, shared(also)),
            ),
          ),
        ),
      factor !== 1 &&
        rows.length > 0 &&
        h(
          "p",
          { class: "hinweis" },
          "Diese Mengen sind umgerechnet. Im Text stehen noch die ursprünglichen.",
        ),
      missing.length > 0 &&
        h(
          "p",
          { class: "hinweis" },
          `Keinem Schritt zugeordnet: ${missing.map(listed).join(", ")}`,
        ),
    );
  }
  const back = button("Zurück", () => move(-1), { symbol: "back" });
  const next = button("Weiter", () => move(1), { kind: "haupt" });
  const progress = h("p", { class: "fortschritt", "aria-live": "polite" });
  const link = `#/kochen/${recipe.id}`;

  async function move(by) {
    if (index + by > last) {
      app.store.removeValue(key);
      const noted = await diaryDialog(app, recipe.id);
      notice(
        `${noted ? "Im Kochtagebuch gespeichert. " : ""}Ist etwas übrig?`,
        { label: "Einlagern", run: () => store(app, recipe) },
      );
      // Inzwischen woanders hingegangen: nicht zurückholen.
      if (location.hash !== link) return;
      app.go(`#/rezept/${recipe.id}`);
      return;
    }
    index += by;
    app.store.setValue(key, { step: index, at: Date.now() });
    show();
    window.scrollTo(0, 0);
  }
  function show() {
    const step = recipe.steps[index];
    const times = [
      ...new Set([
        ...(step.device?.seconds ? [step.device.seconds] : []),
        ...timesInText(step.text),
      ]),
    ];
    const title = step.title || `Schritt ${index + 1}`;
    progress.textContent = `Schritt ${index + 1} von ${last + 1}`;
    back.disabled = index === 0;
    next.lastChild.textContent = index === last ? "Fertig" : "Weiter";
    box.replaceChildren(
      ...[
        index === 0 && lastNote(recipe),
        h("h1", {}, title),
        step.text && h("p", { class: "kochtext" }, step.text),
        ingredientsHere(),
        step.device && deviceStrip(step.device),
        explanation(step),
        times.length > 0 &&
          h(
            "div",
            { class: "knopfreihe" },
            times.map((seconds) =>
              button(
                `Timer ${formatSeconds(seconds)}`,
                () => startTimer(title, seconds, link),
                { symbol: "clock" },
              ),
            ),
          ),
      ].filter(Boolean),
    );
  }
  show();
  return [
    h(
      "nav",
      { class: "leiste" },
      h(
        "a",
        { class: "zurueck", href: `#/rezept/${recipe.id}` },
        icon("close"),
        "Beenden",
      ),
      progress,
    ),
    box,
    h(
      "details",
      { class: "kochzutaten" },
      h("summary", {}, "Alle Zutaten ansehen"),
      factor !== 1 &&
        h(
          "p",
          { class: "hinweis" },
          "Umgerechnet. Im Text der Schritte stehen noch die ursprünglichen Mengen.",
        ),
      h(
        "ul",
        {},
        recipe.ingredients.map((item) => h("li", {}, listed(item))),
      ),
    ),
    h("div", { class: "kochknoepfe" }, back, next),
  ];
}
