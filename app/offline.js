// Hält die App ohne Netz startklar. Rezepte liegen in der lokalen Datenbank,
// nicht hier. VERSION setzt „npm run sammlung:version“ aus dem Dateiinhalt.
const VERSION = "fb8ac3fe46f4";
const CACHE = "rezeptwerkstatt-" + VERSION;
const FILES = [
  "./",
  "abgleich.js",
  "app.js",
  "bearbeiten.js",
  "beispiel.jpg",
  "beispiel.js",
  "dom.js",
  "einkauf.js",
  "einkaufsliste.js",
  "einlesen-text.js",
  "einlesen.js",
  "einstellungen.js",
  "kochen.js",
  "mengen.js",
  "timer.js",
  "vorschlaege.js",
  "github.js",
  "manifest.webmanifest",
  "modell.js",
  "bestand.js",
  "lernen-ansicht.js",
  "lernrezepte.js",
  "navigation.js",
  "planen-ansicht.js",
  "schrift.woff2",
  "schrittzutaten.js",
  "versuche.js",
  "versuche-ansicht.js",
  "vorkochen-ansicht.js",
  "speicher.js",
  "stil.css",
  "symbol-192.png",
  "symbol-512.png",
  "veroeffentlichen.js",
  "webseite.js",
  "niedrigtemperatur.js",
  "niedrigtemperatur-ansicht.js",
  "pruefung.js",
  "quellen.js",
  "tagebuch.js",
  "texturen.js",
  "texturen-ansicht.js",
  "vorrat.js",
  "vorratsansicht.js",
  "wochenansicht.js",
  "wochenplan.js",
  "belege.js",
  "erklaerungen.js",
  "erklaerungen-ansicht.js",
  "gar-assistent.js",
  "gar-assistent-ansicht.js",
  "menue.js",
  "menue-ansicht.js",
  "pannen.js",
  "techniken.js",
  "vergleich.js",
  "vergleich-ansicht.js",
  "wissen-ansicht.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          FILES.map((file) => new Request(file, { cache: "reload" })),
        ),
      ),
  );
});
self.addEventListener("message", (event) => {
  if (event.data === "uebernehmen") self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("rezeptwerkstatt-") && key !== CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  if (
    event.request.method !== "GET" ||
    url.origin !== scope.origin ||
    !url.pathname.startsWith(scope.pathname)
  )
    return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(event.request, { ignoreSearch: true }))
      .then((hit) => hit ?? fetch(event.request)),
  );
});
