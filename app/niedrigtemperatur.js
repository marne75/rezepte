// Nachschlagewerte zum Garen bei Niedrigtemperatur, jeder mit Quelle.
// Ausgewählte Einzelwerte, abgerufen am 28.12.2026; keine Kopie der Tabellen.
// Die App überträgt nichts davon in ein Rezept: Fleisch und Fisch bekommen
// weiterhin keine automatischen Cookit-Vorschläge.

export const sources = {
  csv: {
    name: "cuisson-sous-vide.com",
    country: "Frankreich",
    link: "https://www.cuisson-sous-vide.com/tableau-temps-temperatures-cuisson-sous-vide.html",
  },
  gourmand: {
    name: "gourmantissimes.com",
    country: "Frankreich",
    link: "https://gourmantissimes.com/les-temperatures-et-durees-ideales-de-la-cuisson-sous-vide-basse-temperature/",
  },
  bloc: {
    name: "bloc-notes-culinaire.com",
    country: "Frankreich",
    link: "https://www.bloc-notes-culinaire.com/2019/10/temperature-de-cuisson-a-coeur-viandes-poissons.html",
  },
  baldwin: {
    name: "sousvideconsulting.fr, nach Douglas Baldwin",
    country: "Frankreich",
    link: "https://sousvideconsulting.fr/infos-sous-vide/tableau-temperatures-temps-cuisson",
  },
  bosch: {
    name: "Bosch-Handbuch 8001382968, S. 61 bis 64",
    country: "Bosch",
    link: null,
  },
  bfr: {
    name: "Bundesinstitut für Risikobewertung, „Sicher verpflegt“ (2024)",
    country: "Amtlich",
    link: "https://www.bfr.bund.de/cm/350/sicher-verpflegt-besonders-empfindliche-personengruppen-in-gemeinschaftseinrichtungen.pdf",
  },
  anses: {
    name: "ANSES, Merkblatt Salmonellen",
    country: "Amtlich",
    link: "https://www.anses.fr/system/files/BIORISK2016SA0080Fi.pdf",
  },
  ansesLow: {
    name: "ANSES, Merkblatt Garen bei Niedrigtemperatur",
    country: "Amtlich",
    link: "https://www.anses.fr/fr/system/files/Anses%20-%20fiche%20cuisson%20basse%20temp%C3%A9rature.pdf",
  },
  ministry: {
    name: "Französisches Landwirtschaftsministerium, „Manger cru“",
    country: "Amtlich",
    link: "https://agriculture.gouv.fr/manger-cru-quels-sont-les-risques-et-comment-les-eviter",
  },
};

// Amtliche und technische Grenzen
export const limits = {
  // BfR: 72 °C im Kern für 2 Minuten; Niedrigtemperatur ab 65 °C mit
  // entsprechend längerer Dauer.
  safeCore: 72,
  lowestCore: 65,
  // ANSES: Erst ab etwa 54 °C werden mehrere Erreger überhaupt abgetötet.
  raw: 54,
  // Bosch-Handbuch: Programm „Sous-vide“ 40 bis 95 °C, Geflügel ab 65 °C,
  // Dauer höchstens 11:59:59.
  deviceMin: 40,
  deviceMax: 95,
  poultry: 65,
  deviceMinutes: 719,
};

const row = (food, bath, minutes, source, note = "") => ({
  food,
  bath: [bath].flat(),
  minutes: [minutes].flat(),
  source,
  note,
});

export const groups = [
  {
    name: "Rind",
    kind: "meat",
    rows: [
      row("Steak, blutig", 54, [90, 240], "csv"),
      row("Steak, rosa", 60, [90, 240], "csv"),
      row("Steak, durch", 63, [90, 240], "csv"),
      row("Rinderkotelett, blutig", 55, 60, "gourmand", "2,5 cm dick"),
      row("Rinderkotelett, rosa", 56, 60, "gourmand", "2,5 cm dick"),
      row("Rinderkotelett, durch", 58, 60, "gourmand", "2,5 cm dick"),
      row("Schulter oder Backe, schmelzend", 74, [720, 1440], "csv"),
      row("Backe", 64, 1020, "gourmand"),
      row("Steak, blutig", 58, [60, 70], "bosch", "180 g je Stück"),
      row("Steak, rosa", 63, [50, 60], "bosch", "180 g je Stück"),
      row("Steak, durch", 70, [45, 55], "bosch", "180 g je Stück"),
    ],
  },
  {
    name: "Kalb und Lamm",
    kind: "meat",
    rows: [
      row("Kalbsfilet oder Kalbsnuss", 64, 45, "gourmand"),
      row("Lammfilet", [56, 62], 25, "gourmand"),
      row("Lammkarree", 62, 90, "gourmand"),
      row("Lammschulter oder Lammkeule", [58, 60], 240, "gourmand"),
    ],
  },
  {
    name: "Schwein",
    kind: "meat",
    rows: [
      row("Kotelett, rosa", 57, [60, 240], "csv"),
      row("Kotelett, durch", 64, [60, 240], "csv"),
      row("Filet", 64, 45, "gourmand"),
      row("Rippchen", 68, 1080, "gourmand"),
      row("Medaillons", 63, [75, 85], "bosch", "80 g je Stück"),
      row("Pulled Pork", 85, [480, 510], "bosch", "1 kg je Stück"),
    ],
  },
  {
    name: "Geflügel",
    kind: "poultry",
    rows: [
      row("Hähnchenbrust, saftig", 63, [90, 240], "csv"),
      row("Hähnchenbrust, fest", 69, [60, 240], "csv"),
      row("Hähnchenkeule", 74, [60, 240], "csv"),
      row("Hähnchenkeule, fällt vom Knochen", 74, [240, 480], "csv"),
      row("Hähnchenkeule mit Knochen", 68, 120, "gourmand"),
      row("Putenbrust", [63, 65], [120, 240], "csv"),
      row("Putenkeule", 80, 120, "gourmand"),
      row("Entenbrust, blutig", 58, 40, "gourmand"),
      row("Entenbrust, rosa", 60, 40, "gourmand"),
    ],
  },
  {
    name: "Fisch",
    kind: "fish",
    rows: [
      row("Lachs, halb gar", 40, [20, 40], "csv"),
      row("Lachs, zart bis fest", [50, 54], [30, 45], "csv"),
      row("Weißer Fisch, glasig", 43, 30, "csv"),
      row("Weißer Fisch, zart", 51, [30, 60], "csv"),
      row("Weißer Fisch, durch", 55, [30, 90], "csv"),
      row("Garnelen", 52, 20, "gourmand"),
      row("Lachsfilet", 56, [30, 35], "bosch", "140 g je Stück"),
      row("Kabeljau", 59, [25, 35], "bosch", "140 g je Stück"),
    ],
  },
  {
    name: "Ei",
    kind: "egg",
    rows: [
      row("Ei in der Schale, Dotter flüssig", 60, 60, "csv"),
      row("Ei in der Schale, Dotter cremig", 63, [45, 60], "csv"),
    ],
  },
  {
    name: "Gemüse und Obst",
    kind: "plant",
    rows: [
      row("Spargel, Brokkoli, bissfest", 84, [15, 40], "csv"),
      row("Möhren und andere Wurzeln", 84, [60, 180], "csv"),
      row("Kartoffeln", 90, 60, "gourmand"),
      row("Artischocken", 90, 45, "gourmand"),
      row("Apfel oder Birne", 75, 45, "gourmand"),
      row("Weiches Obst, z. B. Pfirsich", 65, 20, "gourmand"),
      row("Champignons, geviertelt", 85, [15, 20], "bosch", "100 g je Beutel"),
      row("Zuckerschoten", 85, [5, 10], "bosch", "150 g je Beutel"),
    ],
  },
];

// Stufen der Einschätzung, gemessen an den amtlichen Werten. Maßgeblich ist
// das untere Ende des Bereichs.
export function safety(kind, bath) {
  if (kind === "plant") return null;
  const lowest = Math.min(...bath);
  if (lowest < limits.raw) return "roh";
  if (lowest < limits.lowestCore) return "darunter";
  return lowest < limits.safeCore ? "dauer" : "erreichbar";
}
export const safetyLabels = {
  roh: "Fast roh",
  darunter: "Unter 65 °C",
  dauer: "Ab 65 °C",
  erreichbar: "Ab 72 °C",
};
export function rowNotes(kind, item) {
  const notes = [];
  if (item.note) notes.push(`${item.note}.`);
  if (kind === "poultry" && Math.min(...item.bath) < limits.poultry)
    notes.push("Bosch verlangt bei Geflügel mindestens 65 °C.");
  if (Math.min(...item.minutes) > limits.deviceMinutes)
    notes.push("Zu lang für den Cookit: Er läuft höchstens knapp 12 Stunden.");
  return notes;
}
// Für empfindliche Menschen nur, was im Wasserbad 72 °C erreichen kann.
export const forSensitive = (kind, item) =>
  kind === "plant" || safety(kind, item.bath) === "erreichbar";

// Kerntemperaturen nach bloc-notes-culinaire.com, für Ofen und Pfanne.
export const coreColumns = ["blutig", "rosa", "gar", "durch"];
export const coreRows = [
  ["Rind", [52, 56, 60, 70]],
  ["Kalb", [52, 56, 60, 70]],
  ["Lamm", [52, 55, 60, 66]],
  ["Schwein", [null, 63, 66, 70]],
  ["Hähnchenbrust", [null, null, 64, 70]],
  ["Hähnchenkeule", [null, null, 65, 75]],
  ["Entenbrust", [55, 57, 60, null]],
];

// Dauer ab Einlegen (5 °C kalt), bis Listerien nach der Quelle auf ein
// Millionstel gesunken sind. Der Cookit kennt nur ganze Grade; 57,5 / 60,5 /
// 63,5 °C der Quelle sind deshalb aufgerundet, nie abgerundet.
export const thicknesses = [20, 30, 40, 50];
export const holdTables = [
  {
    name: "Rind",
    rows: [
      [55, [97, 123, 160, 204]],
      [58, [62, 89, 123, 165]],
      [61, [41, 66, 98, 136]],
      [64, [31, 54, 83, 117]],
    ],
  },
  {
    name: "Geflügel",
    rows: [[66, [26, 51, 82, 119]]],
  },
];
