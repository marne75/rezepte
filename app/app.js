import {
  button,
  confirmDialog,
  dialog,
  h,
  icon,
  iconButton,
  notice,
} from "./dom.js";
import { addToListDialog, shoppingView } from "./einkaufsliste.js";
import { importView } from "./einlesen.js";
import { explanation } from "./erklaerungen-ansicht.js";
import { assistantView } from "./gar-assistent-ansicht.js";
import { menuView } from "./menue-ansicht.js";
import { createNavigation } from "./navigation.js";
import { planView, scheduleDialog } from "./planen-ansicht.js";
import { lowTemperatureView } from "./niedrigtemperatur-ansicht.js";
import { recipeWarnings } from "./pruefung.js";
import { diaryPanel, starText } from "./tagebuch.js";
import { textureView } from "./texturen-ansicht.js";
import { compareView, variantsPanel } from "./vergleich-ansicht.js";
import { lessonView } from "./lernen-ansicht.js";
import { newSeriesFor, trialsPanel, trialsView } from "./versuche-ansicht.js";
import { batchView, storeDialog } from "./vorkochen-ansicht.js";
import { moveOldPantry } from "./bestand.js";
import { helpView, knowledgeView, techniqueView } from "./wissen-ansicht.js";
import { pantryView } from "./vorratsansicht.js";
import { cookView, keepAwake } from "./kochen.js";
import { scaleAmount } from "./mengen.js";
import { initTimers } from "./timer.js";
import { asCopy, synchronize } from "./abgleich.js";
import { exampleRecipe } from "./beispiel.js";
import { editor } from "./bearbeiten.js";
import { exportBackup, settingsView } from "./einstellungen.js";
import { createGitHub } from "./github.js";
import {
  averageStars,
  categories,
  deviceIssues,
  formatMinutes,
  formatSeconds,
  groupIngredients,
  matches,
  newId,
  publishIssues,
  safeLink,
} from "./modell.js";
import { createStore, openDatabase } from "./speicher.js";
import {
  pageUrl,
  publish,
  siteFor,
  unpublish,
  waitUntilLive,
} from "./veroeffentlichen.js";
import { rootOf } from "./vergleich.js";
import { fingerprint } from "./webseite.js";

const view = document.getElementById("ansicht");
const app = {
  store: null,
  connection: null,
  sync: { state: "aus", message: "" },
  site: () =>
    app.connection
      ? siteFor(app.connection.owner, app.connection.publicRepo)
      : null,
  // Alle Rezepte, die nicht im Papierkorb liegen.
  recipes: async () =>
    (await app.store.all())
      .filter((entry) => !entry.purged && entry.recipe.deletedAt === null)
      .map((entry) => entry.recipe)
      .sort((a, b) => a.title.localeCompare(b.title, "de")),
  backBar: (href = "#/", label = "Alle Rezepte") =>
    h(
      "nav",
      { class: "leiste" },
      h("a", { class: "zurueck", href }, icon("back"), label),
    ),
  // Kochansicht mit den Portionen, die im Menü geplant sind.
  cook(recipe, servings) {
    if (recipe.servings && servings) wanted.set(recipe.id, servings);
    app.go(`#/kochen/${recipe.id}`);
  },
  go(hash) {
    location.hash = hash;
  },
  render,
  scheduleSync,
  syncNow,
  setConnection,
};

// ---------- Fotos ----------
const photoUrls = new Map();
export async function photoUrl(id) {
  if (!id) return null;
  if (!photoUrls.has(id)) {
    const blob = await app.store.photo(id);
    if (!blob) return null;
    photoUrls.set(id, URL.createObjectURL(blob));
  }
  return photoUrls.get(id);
}
app.photoUrl = photoUrl;

function picture(recipe, className) {
  const box = h("div", {
    class: `${className} bild ton-${categories.indexOf(recipe.category)}`,
  });
  const initial = (recipe.title.trim()[0] ?? "?").toUpperCase();
  box.append(h("span", { class: "initiale", "aria-hidden": "true" }, initial));
  photoUrl(recipe.photoId).then((url) => {
    if (url) box.replaceChildren(h("img", { src: url, alt: "" }));
  });
  return box;
}

// ---------- Abgleich ----------
async function setConnection(connection) {
  const before = app.connection;
  app.connection = connection;
  if (connection) await app.store.setValue("verbindung", connection);
  else await app.store.removeValue("verbindung");
  const target = (value) => value && `${value.owner}/${value.privateRepo}`;
  const previous = await app.store.value("abgleichsziel");
  if (connection?.privateRepo && target(connection) !== previous) {
    await app.store.resetSync();
    await app.store.setValue("abgleichsziel", target(connection));
  }
  if (before !== connection) setSync("aus");
}

function setSync(state, message = "") {
  app.sync = { state, message };
  const old = document.querySelector(".abgleich");
  if (old) old.replaceWith(syncBadge());
}
const syncLabels = {
  aus: "Nur auf diesem Gerät",
  laeuft: "Gleicht ab …",
  fertig: "Abgeglichen",
  offline: "Offline, wird später abgeglichen",
  fehler: "Abgleich klappt nicht",
};
function syncBadge() {
  const { state, message } = app.sync;
  return h(
    "button",
    {
      type: "button",
      class: `abgleich ist-${state}`,
      title: message,
      onclick: () => {
        if (!app.connection?.privateRepo || state === "fehler")
          app.go("#/einstellungen");
        else syncNow();
      },
    },
    icon("cloud"),
    syncLabels[state],
  );
}

let navigation = null;
let syncTimer;
function scheduleSync() {
  navigation?.recount();
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, 1500);
}
let syncing = null;
let syncAgain = false;
function syncNow() {
  if (!app.connection?.privateRepo) return Promise.resolve();
  if (syncing) {
    syncAgain = true;
    return syncing;
  }
  syncing = runSync().finally(() => {
    syncing = null;
    if (syncAgain) {
      syncAgain = false;
      scheduleSync();
    }
  });
  return syncing;
}
async function runSync() {
  const { token, owner, privateRepo } = app.connection;
  setSync("laeuft");
  try {
    const work = () =>
      synchronize(app.store, createGitHub(token), `${owner}/${privateRepo}`);
    // Zwei offene Fenster sollen nicht gleichzeitig abgleichen.
    const result = await (navigator.locks
      ? navigator.locks.request("rezepte-abgleich", work)
      : work());
    if (result.unreadable.length)
      setSync(
        "fehler",
        `${result.unreadable.length} Datei(en) der Sammlung konnten nicht gelesen werden. Lade die App neu, falls du sie woanders schon aktualisiert hast.`,
      );
    else setSync("fertig");
    if (result.copies)
      notice(
        "Ein Rezept wurde auf zwei Geräten geändert. Beide Fassungen sind da.",
      );
    if (result.received || result.copies) {
      navigation.recount();
      if (!isBusy()) render({ keepScroll: true });
    }
  } catch (error) {
    if (error.status === 0 && !navigator.onLine) setSync("offline");
    else setSync("fehler", error.message);
  }
}

// ---------- Übersicht ----------
const filter = { query: "", category: "" };

async function homeView() {
  const recipes = await app.recipes();
  const header = h(
    "header",
    { class: "kopf" },
    h("h1", {}, "Rezeptwerkstatt"),
    h(
      "div",
      { class: "kopf-rechts" },
      iconButton("Einstellungen", "gear", () => app.go("#/einstellungen")),
    ),
  );
  if (!recipes.length)
    return [header, emptyState(), app.connection && syncBadge()];

  const used = categories.filter((name) =>
    recipes.some((recipe) => recipe.category === name),
  );
  if (filter.category !== "favoriten" && !used.includes(filter.category))
    filter.category = "";
  const grid = h("ul", { class: "karten" });
  const count = h("p", { class: "anzahl", role: "status" });
  const show = () => {
    const found = recipes.filter(
      (recipe) =>
        matches(recipe, filter.query) &&
        (!filter.category ||
          (filter.category === "favoriten"
            ? recipe.favorite
            : recipe.category === filter.category)),
    );
    count.textContent = found.length
      ? `${found.length} ${found.length === 1 ? "Rezept" : "Rezepte"}`
      : "Nichts gefunden. Suche nach einem Namen oder einer Zutat.";
    grid.replaceChildren(...found.map(card));
  };
  const chips = h("div", {
    class: "chips",
    role: "group",
    "aria-label": "Kategorie",
  });
  const showChips = () =>
    chips.replaceChildren(
      ...[
        ["", "Alle"],
        ...(recipes.some((recipe) => recipe.favorite)
          ? [["favoriten", "Favoriten"]]
          : []),
        ...used.map((name) => [name, name]),
      ].map(([value, label]) =>
        h(
          "button",
          {
            type: "button",
            "aria-pressed": String(filter.category === value),
            onclick: () => {
              filter.category = value;
              showChips();
              show();
            },
          },
          label,
        ),
      ),
    );
  showChips();
  show();
  return [
    header,
    await backupReminder(recipes.length),
    h(
      "div",
      { class: "werkzeugleiste" },
      h(
        "label",
        { class: "suche" },
        icon("search"),
        h("input", {
          type: "search",
          placeholder: "Name oder Zutat suchen",
          "aria-label": "Rezepte suchen",
          value: filter.query,
          oninput: (event) => {
            filter.query = event.target.value;
            show();
          },
        }),
      ),
      button("Neues Rezept", addDialog, {
        kind: "haupt neu",
        symbol: "plus",
      }),
    ),
    chips,
    h("div", { class: "zeile" }, count, syncBadge()),
    grid,
  ];
}

// Ohne Abgleich gibt es die Rezepte nur hier. Dann ab und zu erinnern.
async function backupReminder(count) {
  if (app.connection?.privateRepo || count < 3) return null;
  const last = await app.store.value("sicherung");
  if (last && Date.now() - last < 30 * 86400000) return null;
  return h(
    "div",
    { class: "erinnerung" },
    h(
      "p",
      {},
      last
        ? "Deine letzte Sicherung ist über einen Monat alt."
        : "Deine Rezepte liegen nur auf diesem Gerät.",
    ),
    button("Jetzt sichern", async () => {
      await exportBackup(app);
      notice("Sicherung gespeichert. Du findest sie bei deinen Downloads.");
      render({ keepScroll: true });
    }),
  );
}

const totalMinutes = (recipe) =>
  (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0);

function card(recipe) {
  const minutes = totalMinutes(recipe);
  const average = averageStars(recipe);
  return h(
    "li",
    {},
    h(
      "a",
      { class: "karte", href: `#/rezept/${recipe.id}` },
      picture(recipe, "kartenbild"),
      h(
        "div",
        { class: "kartentext" },
        h("h2", {}, recipe.title),
        h(
          "p",
          {},
          [recipe.category, minutes && formatMinutes(minutes)]
            .filter(Boolean)
            .join(" · "),
        ),
        h(
          "p",
          { class: "marken" },
          average !== null &&
            h(
              "span",
              { class: "bewertung" },
              icon("star"),
              h("b", { class: "unsichtbar" }, "Bewertung "),
              starText(average),
            ),
          recipe.favorite && h("span", {}, icon("heart"), "Favorit"),
          recipe.published && h("span", {}, icon("check"), "Für Bosch online"),
        ),
      ),
    ),
  );
}

function emptyState() {
  return h(
    "section",
    { class: "leer" },
    h("h2", {}, "So geht es los"),
    h(
      "ol",
      { class: "anleitung gross" },
      [
        [
          "Rezept hinzufügen",
          "Schreib es selbst, oder lies es aus Text, Webseite oder Foto ein.",
        ],
        [
          "Kochen",
          "Die App führt dich Schritt für Schritt, mit Mengen und Timern.",
        ],
        [
          "In die Bosch-App geben, wenn du willst",
          "Das geht später bei jedem Rezept. Zum Kochen brauchst du es nicht.",
        ],
      ].map(([title, text]) =>
        h("li", {}, h("h3", {}, title), h("p", {}, text)),
      ),
    ),
    h(
      "div",
      { class: "knopfreihe" },
      button("Erstes Rezept hinzufügen", addDialog, {
        kind: "haupt",
        symbol: "plus",
      }),
      button("Mit einem Beispiel ausprobieren", addExample),
    ),
    !app.connection &&
      h(
        "p",
        { class: "hinweis" },
        "Du hast schon Rezepte auf einem anderen Gerät? ",
        h("a", { href: "#/einstellungen" }, "Hierher holen"),
      ),
  );
}

async function addDialog() {
  const choice = (label, text, symbol, close, value) =>
    h(
      "button",
      { type: "button", class: "wahl", onclick: () => close(value) },
      icon(symbol),
      h("span", {}, h("b", {}, label), h("small", {}, text)),
    );
  const target = await dialog("Neues Rezept", (close) => [
    choice(
      "Einlesen",
      "Aus kopiertem Text, von einer Webseite oder vom Foto",
      "camera",
      close,
      "#/einlesen",
    ),
    choice(
      "Selbst schreiben",
      "Mit einem leeren Rezept anfangen",
      "edit",
      close,
      "#/neu",
    ),
    h(
      "div",
      { class: "knopfreihe" },
      button("Abbrechen", () => close()),
    ),
  ]);
  if (target) app.go(target);
}

async function addExample() {
  const photoId = newId();
  const response = await fetch("beispiel.jpg");
  if (response.ok) await app.store.savePhoto(photoId, await response.blob());
  const recipe = exampleRecipe(response.ok ? photoId : null);
  await app.store.save(recipe);
  scheduleSync();
  app.go(`#/rezept/${recipe.id}`);
}

// ---------- Rezept ----------
async function recipeView(id) {
  const entry = await app.store.get(id);
  if (!entry || entry.purged || entry.recipe.deletedAt !== null)
    return missingView();
  const { recipe } = entry;
  document.title = `${recipe.title} – Rezeptwerkstatt`;
  const change = async (changes) => {
    const current = await app.store.get(id);
    await app.store.save({ ...current.recipe, ...changes });
    scheduleSync();
  };
  const minutes = totalMinutes(recipe);
  const fact = (label, value) =>
    value && h("div", {}, h("dt", {}, label), h("dd", {}, value));
  const link = safeLink(recipe.source);
  return [
    h(
      "nav",
      { class: "leiste" },
      h("a", { class: "zurueck", href: "#/" }, icon("back"), "Alle Rezepte"),
      h(
        "div",
        { class: "kopf-rechts" },
        iconButton(
          recipe.favorite ? "Aus Favoriten entfernen" : "Zu Favoriten",
          "heart",
          async () => {
            await change({ favorite: !recipe.favorite });
            render({ keepScroll: true });
          },
          { "aria-pressed": String(recipe.favorite) },
        ),
        button("Bearbeiten", () => app.go(`#/bearbeiten/${id}`), {
          symbol: "edit",
        }),
      ),
    ),
    h(
      "article",
      { class: "rezept" },
      h(
        "header",
        { class: `rezeptkopf ${recipe.photoId ? "" : "ohne-foto"}` },
        picture(recipe, "titelbild"),
        h(
          "div",
          {},
          h("p", { class: "kategorie" }, recipe.category),
          h("h1", {}, recipe.title),
          recipe.description &&
            h("p", { class: "vorspann" }, recipe.description),
          recipe.steps.length > 0 &&
            h(
              "div",
              { class: "knopfreihe kochstart" },
              button("Jetzt kochen", () => app.go(`#/kochen/${id}`), {
                kind: "haupt",
                symbol: "clock",
              }),
              button(
                "Einplanen",
                () =>
                  scheduleDialog(
                    app,
                    recipe,
                    wanted.get(recipe.id) ?? recipe.servings,
                  ),
                { symbol: "calendar" },
              ),
            ),
          h(
            "dl",
            { class: "fakten" },
            fact(
              "Menge",
              recipe.servings && `${recipe.servings} ${recipe.servingsUnit}`,
            ),
            fact(
              "Vorbereitung",
              recipe.prepMinutes && formatMinutes(recipe.prepMinutes),
            ),
            fact(
              "Garzeit",
              recipe.cookMinutes && formatMinutes(recipe.cookMinutes),
            ),
            recipe.prepMinutes && recipe.cookMinutes
              ? fact("Insgesamt", formatMinutes(minutes))
              : null,
          ),
        ),
      ),
      h(
        "div",
        { class: "rezeptkoerper" },
        h(
          "section",
          { class: "zutaten" },
          h("h2", {}, "Zutaten"),
          servingsStepper(recipe),
          recipe.ingredients.length
            ? groupIngredients(recipe.ingredients).map((group) => [
                group.name && h("h3", {}, group.name),
                h(
                  "ul",
                  {},
                  group.items.map((item) =>
                    h(
                      "li",
                      {},
                      h(
                        "span",
                        { class: "menge" },
                        scaleAmount(item.amount, factorFor(recipe)),
                      ),
                      h("span", {}, item.name),
                    ),
                  ),
                ),
              ])
            : h("p", { class: "hinweis" }, "Noch keine Zutaten eingetragen."),
          recipe.ingredients.length > 0 &&
            button(
              "Auf die Einkaufsliste",
              () => addToListDialog(app, recipe, factorFor(recipe)),
              { symbol: "cart" },
            ),
        ),
        h(
          "section",
          { class: "zubereitung" },
          h("h2", {}, "Zubereitung"),
          recipe.steps.length
            ? h(
                "ol",
                {},
                recipe.steps.map((step) =>
                  h(
                    "li",
                    {},
                    step.title && h("h3", {}, step.title),
                    step.text && h("p", {}, step.text),
                    step.device && deviceStrip(step.device),
                    explanation(step),
                  ),
                ),
              )
            : h("p", { class: "hinweis" }, "Noch keine Schritte eingetragen."),
          (recipe.notes || recipe.source) &&
            h(
              "div",
              { class: "privat" },
              h("h2", {}, "Nur für dich"),
              recipe.notes && h("p", { class: "umbruch" }, recipe.notes),
              recipe.source &&
                h(
                  "p",
                  {},
                  "Quelle: ",
                  link
                    ? h(
                        "a",
                        { href: link, target: "_blank", rel: "noopener" },
                        new URL(link).hostname.replace(/^www\./, ""),
                      )
                    : recipe.source,
                ),
            ),
        ),
      ),
      recipe.steps.length > 0 &&
        h(
          "section",
          { class: "uebrig" },
          h("h2", {}, "Etwas übrig?"),
          h(
            "p",
            { class: "hinweis" },
            "Hebe Portionen im Kühlschrank oder Gefrierfach auf. Die App merkt sich, wie lange sie halten.",
          ),
          button("Portionen einlagern", () => storeDialog(app, recipe), {
            symbol: "pot",
          }),
        ),
      diaryPanel(app, recipe),
      variantsPanel(recipe, await app.recipes()),
      await trialsPanel(app, recipe),
      await boschPanel(recipe, change),
      h(
        "details",
        { class: "fuss" },
        h("summary", {}, "Mehr"),
        h(
          "div",
          { class: "knopfreihe" },
          button(
            "Kopie anlegen",
            async () => {
              const copy = {
                ...asCopy(recipe, "Kopie"),
                diary: [],
                variantOf: null,
              };
              await app.store.save(copy);
              scheduleSync();
              app.go(`#/bearbeiten/${copy.id}`);
            },
            { symbol: "copy" },
          ),
          button(
            "Variante anlegen",
            async () => {
              const copy = {
                ...asCopy(recipe, "Variante"),
                diary: [],
                variantOf: rootOf(recipe),
              };
              await app.store.save(copy);
              scheduleSync();
              app.go(`#/bearbeiten/${copy.id}`);
              notice(
                "Ändere, was du ausprobieren willst. Danach kannst du beide vergleichen.",
              );
            },
            { symbol: "compare" },
          ),
          button("Versuchsreihe", () => newSeriesFor(app, recipe), {
            symbol: "flask",
          }),
          button(
            "Löschen",
            async () => {
              await change({ deletedAt: Date.now() });
              app.go("#/");
              notice(`„${recipe.title}“ liegt jetzt im Papierkorb.`, {
                label: "Rückgängig",
                run: async () => {
                  await change({ deletedAt: null });
                  render();
                },
              });
            },
            { symbol: "trash", kind: "gefahr" },
          ),
        ),
      ),
    ),
  ];
}

// Gewünschte Portionen je Rezept, nur für diese Sitzung. Das gespeicherte
// Rezept bleibt unverändert.
const wanted = new Map();
const factorFor = (recipe) =>
  recipe.servings
    ? (wanted.get(recipe.id) ?? recipe.servings) / recipe.servings
    : 1;
function servingsStepper(recipe) {
  if (!recipe.servings || !recipe.ingredients.length) return null;
  const current = wanted.get(recipe.id) ?? recipe.servings;
  const set = (value) => {
    if (value === recipe.servings) wanted.delete(recipe.id);
    else wanted.set(recipe.id, value);
    render({ keepScroll: true }).then(() =>
      document
        .querySelector(
          value < current ? "[data-menge=weniger]" : "[data-menge=mehr]",
        )
        ?.focus({ preventScroll: true }),
    );
  };
  return [
    h(
      "div",
      { class: "portionen", role: "group", "aria-label": "Menge umrechnen" },
      iconButton(
        "Weniger",
        "minus",
        () => set(Math.max(1, Math.ceil(current) - 1)),
        {
          disabled: current <= 1,
          "data-menge": "weniger",
        },
      ),
      h(
        "span",
        { "aria-live": "polite" },
        h("b", {}, String(current)),
        " ",
        recipe.servingsUnit,
      ),
      iconButton(
        "Mehr",
        "plus",
        () => set(Math.min(999, Math.floor(current) + 1)),
        {
          "data-menge": "mehr",
        },
      ),
    ),
    current !== recipe.servings &&
      h(
        "p",
        { class: "status" },
        `Umgerechnet von ${recipe.servings} ${recipe.servingsUnit}. Mengen im Text der Schritte und die Zeiten bleiben, wie sie sind. Beachte die Füllgrenze von 3 Litern im Cookit.`,
        h("br"),
        button("Zurücksetzen", () => set(recipe.servings), { kind: "leise" }),
      ),
  ];
}

function deviceStrip(device) {
  const cell = (label, value) =>
    h("div", {}, h("dt", {}, label), h("dd", {}, value));
  const issues = deviceIssues(device);
  return h(
    "div",
    { class: "geraet" },
    h(
      "dl",
      {},
      cell("Werkzeug", device.tool),
      device.speed !== null && cell("Stufe", String(device.speed)),
      cell(
        "Temperatur",
        device.temperatureC === null ? "aus" : `${device.temperatureC} °C`,
      ),
      device.seconds !== null && cell("Dauer", formatSeconds(device.seconds)),
    ),
    issues.map((issue) => h("p", { class: "fehler" }, issue)),
  );
}

function missingView() {
  return [
    h(
      "nav",
      { class: "leiste" },
      h("a", { class: "zurueck", href: "#/" }, icon("back"), "Alle Rezepte"),
    ),
    h(
      "section",
      { class: "leer" },
      h("h1", {}, "Dieses Rezept gibt es hier nicht"),
      h(
        "p",
        {},
        "Vielleicht liegt es im ",
        h("a", { href: "#/einstellungen" }, "Papierkorb"),
        ".",
      ),
    ),
  ];
}

// ---------- Bosch ----------
const waiting = new Map();

async function boschPanel(recipe, change) {
  const { published } = recipe;
  const site = app.site();
  const panel = h(
    "section",
    { class: "bosch" },
    h("h2", {}, "In die Bosch-App"),
  );
  if (!site) {
    panel.append(
      h(
        "p",
        {},
        published
          ? "Dieses Rezept ist online. Verbinde die App mit GitHub, um den Link zu sehen."
          : "Damit die Bosch-App das Rezept lesen kann, muss es auf deiner Rezeptseite stehen. Dafür verbindest du die App einmal mit GitHub.",
      ),
      button("Mit GitHub verbinden", () => app.go("#/einstellungen"), {
        kind: "haupt",
      }),
    );
    return panel;
  }
  const upload = () => uploadDialog(recipe, change);
  if (!published) {
    panel.append(
      h(
        "p",
        {},
        "Lade das Rezept auf deine Rezeptseite hoch. Danach bekommst du einen Link für den Rezept-Converter der Bosch-App.",
      ),
      button("Hochladen", upload, { kind: "haupt", symbol: "upload" }),
    );
    return panel;
  }
  const url = pageUrl(site, published.slug);
  const state = waiting.get(recipe.id);
  if (state === "wartet")
    panel.append(
      h(
        "p",
        { class: "status" },
        "Hochgeladen. GitHub stellt die Seite gerade bereit, das dauert meist ein bis zwei Minuten.",
      ),
    );
  else if (state === "langsam")
    panel.append(
      h(
        "p",
        { class: "status" },
        "Hochgeladen, aber die Seite zeigt den neuen Stand noch nicht. Öffne den Link in ein paar Minuten selbst, bevor du ihn in die Bosch-App einfügst.",
      ),
    );
  const current = await fingerprint(recipe, published.withDevice);
  const changed = current !== published.fingerprint;
  if (changed)
    panel.append(
      h(
        "p",
        { class: "status" },
        "Du hast das Rezept seit dem Hochladen geändert. Online steht noch die alte Fassung.",
      ),
    );
  panel.append(
    h(
      "a",
      { class: "adresse", href: url, target: "_blank", rel: "noopener" },
      url,
    ),
    h(
      "div",
      { class: "knopfreihe" },
      changed &&
        button("Neu hochladen", upload, { kind: "haupt", symbol: "upload" }),
      button(
        "Link kopieren",
        async () => {
          try {
            await navigator.clipboard.writeText(url);
            notice("Link kopiert.");
          } catch {
            notice("Kopieren ging nicht. Halte den Link gedrückt.");
          }
        },
        { symbol: "copy", kind: changed ? "" : "haupt" },
      ),
      navigator.share &&
        button(
          "Teilen",
          () => navigator.share({ title: recipe.title, url }).catch(() => {}),
          { symbol: "share" },
        ),
    ),
    h(
      "ol",
      { class: "anleitung" },
      h("li", {}, "Kopiere den Link."),
      h("li", {}, "Öffne in der Bosch-App den AI Recipe Converter."),
      h("li", {}, "Füge den Link ein und prüfe die Werte, bevor du kochst."),
    ),
    h(
      "div",
      { class: "knopfreihe" },
      !changed && button("Anders hochladen", upload, { kind: "leise" }),
      button(
        "Von der Seite nehmen",
        async () => {
          const yes = await confirmDialog(
            "Von der Rezeptseite nehmen?",
            "Der Link funktioniert dann nicht mehr. In deiner Sammlung und in der Bosch-App bleibt das Rezept. Frühere Fassungen bleiben im Verlauf auf GitHub sichtbar.",
            "Entfernen",
          );
          if (!yes) return;
          try {
            await unpublish(
              createGitHub(app.connection.token),
              site,
              published.slug,
            );
            waiting.delete(recipe.id);
            await change({ published: null });
            render({ keepScroll: true });
            notice("Das Rezept ist nicht mehr online.");
          } catch (error) {
            notice(error.message);
          }
        },
        { kind: "leise" },
      ),
    ),
  );
  return panel;
}

async function uploadDialog(recipe, change) {
  const hasDevice = recipe.steps.some((step) => step.device);
  const done = await dialog("Öffentlich hochladen", (close) => {
    const withDevice = h("input", {
      type: "checkbox",
      checked: hasDevice && recipe.published?.withDevice !== false,
      onchange: () => check(),
    });
    const hints = h("div", { class: "pruefung", "aria-live": "polite" });
    // Gesperrt wird nur, was fehlt oder am Gerät nicht geht. Alles andere
    // sind Hinweise, mit denen man trotzdem hochladen kann.
    function check() {
      const useDevice = hasDevice && withDevice.checked;
      const blocked = publishIssues(recipe, useDevice);
      const warnings = useDevice ? recipeWarnings(recipe) : [];
      const found = blocked.length + warnings.length > 0;
      const [state, title] = blocked.length
        ? ["ist-gesperrt", "Das muss noch geändert werden"]
        : warnings.length
          ? [
              "ist-hinweis",
              `${warnings.length} ${warnings.length === 1 ? "Stelle" : "Stellen"} zum Nachsehen`,
            ]
          : ["ist-gut", useDevice ? "Geprüft, nichts aufgefallen" : "Bereit"];
      hints.className = `pruefung ${state}`;
      hints.replaceChildren(
        ...[
          h("h3", {}, icon(found ? "warning" : "check"), title),
          !found &&
            !useDevice &&
            h(
              "p",
              {},
              "Werkzeug, Stufe, Temperatur und Zeit wählt die Bosch-App.",
            ),
          found &&
            h(
              "ul",
              {},
              blocked.map((text) => h("li", {}, text)),
              warnings.map(({ index, title, text }) =>
                h(
                  "li",
                  {},
                  h(
                    "b",
                    {},
                    `Schritt ${index + 1}${title ? `, ${title}` : ""}: `,
                  ),
                  text,
                ),
              ),
            ),
          found &&
            button(
              "Rezept bearbeiten",
              () => {
                close();
                app.go(`#/bearbeiten/${recipe.id}`);
              },
              { symbol: "edit" },
            ),
        ].filter(Boolean),
      );
      send.disabled = blocked.length > 0;
      send.lastChild.textContent =
        found && !blocked.length ? "Trotzdem hochladen" : "Hochladen";
    }
    const own = h("input", { type: "checkbox" });
    const problems = h("div", { class: "fehler", role: "alert" });
    const send = button("Hochladen", start, {
      kind: "haupt",
      symbol: "upload",
    });
    check();
    async function start() {
      const useDevice = hasDevice && withDevice.checked;
      const issues = publishIssues(recipe, useDevice);
      if (!own.checked)
        issues.push("Bestätige bitte, dass Text und Foto von dir sind.");
      problems.replaceChildren(...issues.map((issue) => h("p", {}, issue)));
      if (issues.length) return;
      send.disabled = true;
      send.lastChild.textContent = "Lädt hoch …";
      try {
        const published = await publish(
          createGitHub(app.connection.token),
          app.site(),
          recipe,
          recipe.photoId && (await app.store.photo(recipe.photoId)),
          useDevice,
        );
        await change({ published });
        close(published);
      } catch (error) {
        problems.replaceChildren(h("p", {}, error.message));
        send.disabled = false;
        send.lastChild.textContent = "Noch einmal versuchen";
      }
    }
    return [
      h(
        "p",
        {},
        "Jeder mit dem Link kann die Seite lesen: Name, Beschreibung, Zutaten, Schritte und Foto. Notizen, Kochtagebuch und Quelle bleiben privat.",
      ),
      hasDevice &&
        h(
          "label",
          { class: "haken" },
          withDevice,
          h(
            "span",
            {},
            "Cookit-Einstellungen mitgeben",
            h(
              "small",
              {},
              "Ohne Haken wählt die Bosch-App Werkzeug, Stufe und Zeit selbst.",
            ),
          ),
        ),
      h(
        "label",
        { class: "haken" },
        own,
        h(
          "span",
          {},
          "Text und Foto sind von mir",
          h(
            "small",
            {},
            "Abgeschriebene Texte und fremde Fotos dürfen nicht auf die Seite.",
          ),
        ),
      ),
      hints,
      problems,
      h(
        "div",
        { class: "knopfreihe" },
        button("Abbrechen", () => close()),
        send,
      ),
    ];
  });
  if (!done) return;
  waiting.set(recipe.id, "wartet");
  await render({ keepScroll: true });
  const live = await waitUntilLive(
    pageUrl(app.site(), done.slug),
    done.fingerprint,
  );
  if (live) waiting.delete(recipe.id);
  else waiting.set(recipe.id, "langsam");
  if (location.hash === `#/rezept/${recipe.id}`)
    await render({ keepScroll: true });
  if (live) notice(`„${recipe.title}“ ist online.`);
}

// ---------- Navigation ----------
// Beim Tippen, in offenen Fenstern und beim Kochen nichts neu zeichnen.
const isBusy = () =>
  /^#\/(neu|bearbeiten|einlesen|kochen|vorrat)/.test(location.hash) ||
  document.querySelector("dialog[open]") !== null ||
  (document.activeElement?.matches("input, textarea, select") ?? false);
const scrollPositions = new Map();
let shownHash = null;
// Text, den Android über „Teilen“ oder das Lesezeichen übergibt.
let shared = "";
let renderCount = 0;

async function render({ keepScroll = false } = {}) {
  const run = ++renderCount;
  const hash = location.hash || "#/";
  const [, page, id] = hash.split("/");
  let content;
  document.title = "Rezeptwerkstatt";
  try {
    if (page === "rezept") content = await recipeView(id);
    else if (page === "neu") content = await editor(app, null);
    else if (page === "bearbeiten")
      content = (await editor(app, id)) ?? missingView();
    else if (page === "einlesen") {
      if (id) shared = decodeURIComponent(id);
      content = await importView(app, shared);
      shared = "";
    } else if (page === "einkauf") content = await shoppingView(app);
    else if (page === "planen" || page === "woche" || (page === "menue" && !id))
      content = await planView(app);
    else if (page === "vorkochen") content = await batchView(app);
    else if (page === "lernen") content = lessonView(app, id);
    else if (page === "versuche") content = await trialsView(app, id);
    else if (page === "vorrat") content = await pantryView(app);
    else if (page === "menue") content = await menuView(app, id);
    else if (page === "wissen") content = knowledgeView(app);
    else if (page === "pannen") content = helpView(app);
    else if (page === "techniken") content = techniqueView(app);
    else if (page === "gar-assistent") content = assistantView(app);
    else if (page === "vergleich")
      content = (await compareView(app, id)) ?? missingView();
    else if (page === "sanft-garen") content = lowTemperatureView(app);
    else if (page === "texturen") content = textureView(app);
    else if (page === "kochen") {
      const entry = await app.store.get(id);
      content =
        (entry &&
          !entry.purged &&
          entry.recipe.deletedAt === null &&
          (await cookView(app, entry.recipe, {
            factor: factorFor(entry.recipe),
            deviceStrip,
            store: storeDialog,
          }))) ||
        missingView();
    } else if (page === "einstellungen") content = await settingsView(app);
    else content = await homeView();
  } catch (error) {
    console.error(error);
    content = h(
      "section",
      { class: "leer" },
      h("h1", {}, "Das hat nicht geklappt"),
      h("p", {}, "Lade die App neu. Deine Rezepte sind weiter gespeichert."),
      button("Neu laden", () => location.reload(), { kind: "haupt" }),
    );
  }
  keepAwake(page === "kochen");
  // Wurde inzwischen weitergeklickt, gilt die neuere Ansicht.
  if (run !== renderCount) return;
  const position = window.scrollY;
  navigation.show(page);
  // Alte Meldungen würden beim Kochen „Beenden“ verdecken.
  if (page === "kochen" && hash !== shownHash)
    document.getElementById("meldung").replaceChildren();
  navigation.recount();
  view.className = page || "start";
  view.replaceChildren(...[content].flat().filter(Boolean));
  if (keepScroll) window.scrollTo(0, position);
  else {
    window.scrollTo(0, page ? 0 : (scrollPositions.get(hash) ?? 0));
    if (shownHash !== null) view.focus({ preventScroll: true });
  }
  shownHash = hash;
}

window.addEventListener("scroll", () => {
  if (shownHash === (location.hash || "#/"))
    scrollPositions.set(shownHash, window.scrollY);
});
window.addEventListener("hashchange", () => {
  document.querySelectorAll("dialog[open]").forEach((box) => box.close());
  render();
});
window.addEventListener("online", syncNow);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  syncNow();
  // Das System gibt den Bildschirm beim Wegwechseln wieder frei.
  if (location.hash.startsWith("#/kochen")) keepAwake(true);
});

async function start() {
  history.scrollRestoration = "manual";
  try {
    app.store = createStore(await openDatabase());
  } catch {
    view.replaceChildren(
      h(
        "section",
        { class: "leer" },
        h("h1", {}, "Der Speicher ist gesperrt"),
        h(
          "p",
          {},
          "Der Browser lässt die App nichts speichern. Öffne sie nicht im privaten Fenster.",
        ),
      ),
    );
    return;
  }
  await moveOldPantry(app.store, newId);
  app.connection = await app.store.value("verbindung");
  const query = new URLSearchParams(location.search);
  if (["titel", "text", "link"].some((name) => query.has(name))) {
    shared = [
      ...new Set(["titel", "text", "link"].map((name) => query.get(name))),
    ]
      .filter(Boolean)
      .join("\n");
    // Android liefert bei einer ganzen Seite nur Titel und Link.
    const link = shared.match(/https?:\/\/\S+/)?.[0];
    if (link && shared.length < link.length + 200) shared = link;
    history.replaceState(null, "", location.pathname + "#/einlesen");
  }
  navigation = createNavigation(app.store);
  view.before(navigation.bar);
  await initTimers(app.store);
  await render();
  syncNow();
  if ("serviceWorker" in navigator) {
    const registration = await navigator.serviceWorker
      .register("offline.js")
      .catch(() => null);
    registration?.addEventListener("updatefound", () => {
      const worker = registration.installing;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller)
          notice("Eine neue Version ist da.", {
            label: "Jetzt laden",
            run: () => {
              navigator.serviceWorker.addEventListener("controllerchange", () =>
                location.reload(),
              );
              worker.postMessage("uebernehmen");
            },
          });
      });
    });
  }
}
start();
