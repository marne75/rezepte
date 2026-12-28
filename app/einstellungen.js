import { button, confirmDialog, field, h, icon, notice } from "./dom.js";
import { mergeItems, readItems } from "./einkauf.js";
import { createGitHub, toBase64 } from "./github.js";
import { readStock } from "./bestand.js";
import { readMenus } from "./menue.js";
import { readRecipe } from "./modell.js";
import { readTrials } from "./versuche.js";
import { readPlan } from "./wochenplan.js";

const defaults = { publicRepo: "rezepte", privateRepo: "rezeptsammlung" };
const tokenLink =
  "https://github.com/settings/personal-access-tokens/new?" +
  new URLSearchParams({
    // Eigener Name je Gerät, damit sich ein verlorenes einzeln sperren lässt.
    name: `Rezeptwerkstatt ${/Android|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? "") ? "Handy" : "Notebook"}`,
    description: "Zugang der Rezept-App auf diesem Gerät",
    expires_in: "366",
    contents: "write",
  });
const outside = (href, label) =>
  h("a", { href, target: "_blank", rel: "noopener" }, label);
const repoName = /^[A-Za-z0-9._-]{1,100}$/;

function connectForm(app) {
  const token = h("input", {
    type: "password",
    autocomplete: "off",
    spellcheck: "false",
    placeholder: "github_pat_…",
  });
  const privateRepo = h("input", { value: defaults.privateRepo });
  const publicRepo = h("input", { value: defaults.publicRepo });
  const withSync = h("input", {
    type: "checkbox",
    checked: true,
    onchange: () => (privateRepo.disabled = !withSync.checked),
  });
  const error = h("p", { class: "fehler", role: "alert" });
  const send = button("Verbinden", connect, { kind: "haupt" });

  async function connect() {
    error.textContent = "";
    const names = [publicRepo.value.trim()];
    if (withSync.checked) names.push(privateRepo.value.trim());
    if (!token.value.trim()) {
      error.textContent = "Füge den Zugangsschlüssel aus Schritt 2 ein.";
      return token.focus();
    }
    if (!names.every((name) => repoName.test(name))) {
      error.textContent =
        "In den Bereichsnamen sind nur Buchstaben, Ziffern, Punkt und Striche erlaubt.";
      return;
    }
    send.disabled = true;
    try {
      const api = createGitHub(token.value.trim());
      const { login: owner } = await api.user();
      const [site, collection] = await Promise.all(
        names.map((name) => api.repo(`${owner}/${name}`)),
      );
      if (!site)
        throw Error(
          `Der Bereich „${names[0]}“ fehlt, oder der Schlüssel gilt nicht für ihn.`,
        );
      if (withSync.checked && !collection)
        throw Error(
          `Der Bereich „${names[1]}“ fehlt, oder der Schlüssel gilt nicht für ihn.`,
        );
      // Die Sammlung kann fremde Texte und Notizen enthalten.
      if (withSync.checked && collection.private !== true)
        throw Error(
          `„${names[1]}“ ist öffentlich. Stelle den Bereich auf GitHub auf „Private“, damit deine Sammlung privat bleibt.`,
        );
      await app.setConnection({
        token: token.value.trim(),
        owner,
        publicRepo: names[0],
        privateRepo: names[1] ?? null,
      });
      await app.syncNow();
      if (app.sync.state === "fehler") notice(app.sync.message);
      else notice("Verbunden.");
      app.render();
    } catch (problem) {
      error.textContent = problem.message;
      send.disabled = false;
    }
  }

  return h(
    "section",
    { class: "block" },
    h("h2", {}, "Mit GitHub verbinden"),
    h(
      "p",
      {},
      "Damit siehst du auf Handy und Notebook dieselben Rezepte und kannst einzelne für die Bosch-App hochladen. Du machst das auf jedem Gerät einmal.",
    ),
    h(
      "ol",
      { class: "anleitung gross" },
      h(
        "li",
        {},
        h("h3", {}, "Privaten Bereich anlegen"),
        h(
          "p",
          {},
          "Nur beim ersten Gerät: Öffne ",
          outside(
            `https://github.com/new?name=${defaults.privateRepo}&visibility=private`,
            "dieses Formular",
          ),
          ", prüfe, dass „Private“ gewählt ist, und tippe auf „Create repository“.",
        ),
      ),
      h(
        "li",
        {},
        h("h3", {}, "Zugangsschlüssel erstellen"),
        h(
          "p",
          {},
          "Öffne ",
          outside(tokenLink, "die Schlüsselseite"),
          ". Wähle unter „Repository access“ den Punkt „Only select repositories“ und dort ",
          h("b", {}, defaults.publicRepo),
          " und ",
          h("b", {}, defaults.privateRepo),
          ". Unter „Permissions“ muss bei „Contents“ „Read and write“ stehen. Tippe auf „Generate token“ und kopiere den Schlüssel.",
        ),
      ),
      h(
        "li",
        {},
        h("h3", {}, "Schlüssel hier einfügen"),
        field(
          "Zugangsschlüssel",
          token,
          "Er bleibt in diesem Browser und geht nur an GitHub.",
        ),
      ),
    ),
    h(
      "details",
      {},
      h("summary", {}, "Andere Namen oder ohne Abgleich"),
      field("Öffentliche Rezeptseite", publicRepo),
      h(
        "label",
        { class: "haken" },
        withSync,
        h("span", {}, "Sammlung zwischen Geräten abgleichen"),
      ),
      field("Private Sammlung", privateRepo),
    ),
    error,
    send,
  );
}

function connectedPanel(app) {
  const { owner, publicRepo, privateRepo } = app.connection;
  return h(
    "section",
    { class: "block" },
    h("h2", {}, "Verbunden mit GitHub"),
    h(
      "p",
      {},
      `Rezeptseite: ${owner}/${publicRepo} (öffentlich)`,
      h("br"),
      privateRepo
        ? `Sammlung: ${owner}/${privateRepo} (privat)`
        : "Die Sammlung bleibt nur auf diesem Gerät.",
    ),
    app.sync.state === "fehler" &&
      h("p", { class: "fehler", role: "alert" }, app.sync.message),
    h(
      "div",
      { class: "knopfreihe" },
      privateRepo &&
        button(
          "Jetzt abgleichen",
          async () => {
            await app.syncNow();
            app.render({ keepScroll: true });
            if (app.sync.state === "fertig") notice("Alles abgeglichen.");
          },
          { symbol: "cloud" },
        ),
      button("Verbindung trennen", async () => {
        const yes = await confirmDialog(
          "Verbindung trennen?",
          "Der Schlüssel wird aus diesem Browser gelöscht. Deine Rezepte bleiben hier und auf GitHub erhalten.",
          "Trennen",
        );
        if (!yes) return;
        await app.setConnection(null);
        app.render();
      }),
    ),
  );
}

export async function backupData(app) {
  const entries = (await app.store.all()).filter((entry) => !entry.purged);
  const photos = {};
  for (const { recipe } of entries) {
    if (!recipe.photoId || photos[recipe.photoId]) continue;
    const blob = await app.store.photo(recipe.photoId);
    if (blob)
      photos[recipe.photoId] = toBase64(
        new Uint8Array(await blob.arrayBuffer()),
      );
  }
  return {
    format: "rezeptwerkstatt",
    version: 1,
    recipes: entries.map((entry) => entry.recipe),
    photos,
    shopping: (await app.store.list()).items,
    plan: (await app.store.list("wochenplan")).items,
    menus: (await app.store.list("menues")).items,
    stock: (await app.store.list("vorraete")).items,
    trials: (await app.store.list("versuche")).items,
  };
}

export async function exportBackup(app) {
  const data = await backupData(app);
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  const day = new Date().toISOString().slice(0, 10);
  h("a", { href: url, download: `rezepte-${day}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  await app.store.setValue("sicherung", Date.now());
}

export async function importBackup(store, content) {
  const data = JSON.parse(content);
  if (data?.format !== "rezeptwerkstatt" || !Array.isArray(data.recipes))
    throw Error("Das ist keine Sicherung aus dieser App.");
  // Erst alles prüfen, dann schreiben.
  const recipes = data.recipes.map(readRecipe);
  let count = 0;
  for (const recipe of recipes) {
    const existing = await store.get(recipe.id);
    // Vorhandene Rezepte nur durch neuere Fassungen ersetzen.
    if (
      existing &&
      !existing.purged &&
      existing.recipe.updatedAt >= recipe.updatedAt
    )
      continue;
    const photo = recipe.photoId && data.photos?.[recipe.photoId];
    if (typeof photo === "string") {
      const bytes = Uint8Array.from(atob(photo), (char) => char.charCodeAt(0));
      await store.savePhoto(
        recipe.photoId,
        new Blob([bytes], { type: "image/jpeg" }),
      );
    }
    await store.save(recipe);
    count++;
  }
  // Einkaufsliste, Pläne, Vorrat und Versuche nur ergänzen, nie überschreiben.
  for (const [name, items] of [
    ["einkauf", readItems(data.shopping)],
    ["wochenplan", readPlan(data.plan)],
    ["menues", readMenus(data.menus)],
    ["vorraete", readStock(data.stock)],
    ["versuche", readTrials(data.trials)],
  ])
    if (Object.keys(items).length)
      await store.changeList((current) => mergeItems(current, items), name);
  return count;
}

async function backupPanel(app) {
  const last = await app.store.value("sicherung");
  const file = h("input", {
    type: "file",
    accept: ".json,application/json",
    class: "unsichtbar",
    "aria-label": "Sicherungsdatei auswählen",
    onchange: async () => {
      const [chosen] = file.files;
      file.value = "";
      if (!chosen) return;
      try {
        const count = await importBackup(app.store, await chosen.text());
        app.scheduleSync();
        notice(
          count
            ? `${count} ${count === 1 ? "Rezept" : "Rezepte"} übernommen.`
            : "Alle Rezepte aus der Sicherung sind schon da.",
        );
        app.render({ keepScroll: true });
      } catch (error) {
        notice(
          error instanceof SyntaxError
            ? "Diese Datei lässt sich nicht lesen."
            : error.message,
        );
      }
    },
  });
  return h(
    "section",
    { class: "block" },
    h("h2", {}, "Sicherung"),
    h(
      "p",
      {},
      "Speichert die ganze Sammlung in einer Datei: Rezepte, Fotos, Kochtagebuch, Wochenplan, Menüs, Vorrat, Versuche und Einkaufsliste. Der Zugangsschlüssel ist nicht enthalten.",
    ),
    h(
      "p",
      { class: "hinweis" },
      last
        ? `Zuletzt gesichert am ${new Date(last).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" })}.`
        : "Auf diesem Gerät noch nie gesichert.",
      " Beim Einlesen bleibt alles erhalten, was neuer ist.",
    ),
    file,
    h(
      "div",
      { class: "knopfreihe" },
      button("Sicherung speichern", async () => {
        await exportBackup(app);
        notice("Sicherung gespeichert. Du findest sie bei deinen Downloads.");
        app.render({ keepScroll: true });
      }),
      button("Sicherung einlesen", () => file.click()),
    ),
  );
}

async function trashPanel(app) {
  const deleted = (await app.store.all())
    .filter((entry) => !entry.purged && entry.recipe.deletedAt !== null)
    .map((entry) => entry.recipe)
    .sort((a, b) => b.deletedAt - a.deletedAt);
  return h(
    "section",
    { class: "block" },
    h("h2", {}, "Papierkorb"),
    !deleted.length && h("p", { class: "hinweis" }, "Der Papierkorb ist leer."),
    h(
      "ul",
      { class: "papierkorb" },
      deleted.map((recipe) =>
        h(
          "li",
          {},
          h("span", {}, recipe.title),
          button("Wiederherstellen", async () => {
            await app.store.save({ ...recipe, deletedAt: null });
            app.scheduleSync();
            app.render({ keepScroll: true });
            notice(`„${recipe.title}“ ist wieder in der Sammlung.`);
          }),
          button(
            "Endgültig löschen",
            async () => {
              const yes = await confirmDialog(
                "Endgültig löschen?",
                `„${recipe.title}“ verschwindet auf allen Geräten.${recipe.published ? " Die öffentliche Seite bleibt online. Stelle das Rezept wieder her, wenn du sie entfernen möchtest." : ""}`,
                "Endgültig löschen",
                { kind: "gefahr" },
              );
              if (!yes) return;
              await app.store.purge(recipe.id);
              // Ohne Abgleich gibt es niemanden, der später aufräumt.
              if (!app.connection?.privateRepo) {
                const { photoId } = recipe;
                await app.store.remove(recipe.id);
                const used = (await app.store.all()).some(
                  (entry) => entry.recipe.photoId === photoId,
                );
                if (photoId && !used) await app.store.removePhoto(photoId);
              }
              app.scheduleSync();
              app.render({ keepScroll: true });
            },
            { kind: "gefahr" },
          ),
        ),
      ),
    ),
  );
}

export async function settingsView(app) {
  return [
    h(
      "nav",
      { class: "leiste" },
      h("a", { class: "zurueck", href: "#/" }, icon("back"), "Alle Rezepte"),
    ),
    h(
      "div",
      { class: "editor" },
      h("h1", {}, "Einstellungen"),
      app.connection ? connectedPanel(app) : connectForm(app),
      await backupPanel(app),
      await trashPanel(app),
    ),
  ];
}
