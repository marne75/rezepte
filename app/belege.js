// Quellen für Erklärungen, Pannenhilfe, Ersatz und Techniken. Abgerufen am
// 28.12.2026; Inhalte in eigenen Worten, nur ausgewählte Einzelwerte.
import { sources as lowTemperature } from "./niedrigtemperatur.js";
import { sources as textures } from "./texturen.js";

export const evidence = {
  handbook: {
    name: "Bosch-Handbuch 8001382968, „So gelingt’s“",
    country: "Bosch",
    link: null,
  },
  boschAroma: {
    name: "Bosch, Röstaromen",
    country: "Bosch",
    link: "https://www.bosch-home.com/de/bosch-erleben/magazin/lecker-kochen/roestaromen",
  },
  bfrToxins: {
    name: "Bundesinstitut für Risikobewertung, Bakterielle Toxine",
    country: "Amtlich",
    link: "https://www.bfr.bund.de/cm/350/verbrauchertipps-schutz-vor-lebensmittelbedingten-erkrankungen-durch-bakterielle-toxine.pdf",
  },
  mealPrep: {
    name: "Bundesinstitut für Risikobewertung, Vorkochen für mehrere Tage (2025)",
    country: "Amtlich",
    link: "https://www.bfr.bund.de/fragen-und-antworten/thema/vorkochen-fuer-mehrere-tage/",
  },
  vzPrep: {
    name: "Verbraucherzentrale Niedersachsen, Meal Prep",
    country: "Deutschland",
    link: "https://www.verbraucherzentrale-niedersachsen.de/themen/ernaehrung-lebensmittel/gesunde-ernaehrung/meal-prep-vorkochen-abfaelle-vermeiden",
  },
  vzFreeze: {
    name: "Verbraucherzentrale Niedersachsen, Einfrieren und Auftauen",
    country: "Deutschland",
    link: "https://www.verbraucherzentrale-niedersachsen.de/wissen/lebensmittel/gesund-ernaehren/tipps-und-tricks-beim-einfrieren-und-auftauen-120371",
  },
  dates: {
    name: "Verbraucherzentrale, Mindesthaltbarkeits- und Verbrauchsdatum",
    country: "Deutschland",
    link: "https://www.verbraucherzentrale.de/wissen/lebensmittel/auswaehlen-zubereiten-aufbewahren/mindesthaltbarkeitsdatum-mhd-ist-nicht-gleich-verbrauchsdatum-13452",
  },
  eggScience: {
    name: "Hervé This, Société chimique de France, Eier garen (2008)",
    country: "Frankreich",
    link: "https://new.societechimiquedefrance.fr/2008-316-fev-p-5-this-2/?lang=en",
  },
  eggSchool: {
    name: "Académie de Versailles, Hotelfachschule, Eier garen",
    country: "Frankreich",
    link: "https://www.hotellerie-restauration.ac-versailles.fr/IMG/pdf/20_mise_en_situation_-_cuisson_des_oeufs.pdf",
  },
  eggSafety: {
    name: "Bundesinstitut für Risikobewertung, Fragen zu Ostereiern",
    country: "Amtlich",
    link: "https://www.bfr.bund.de/fragen-und-antworten/thema/ausgewaehlte-fragen-und-antworten-zu-ostereiern/",
  },
  bfrCore: lowTemperature.bfr,
  anses: textures.anses,
  inrae: {
    name: "Hervé This, INRAE, Mayonnaise",
    country: "Frankreich",
    link: "https://icmpg.hub.inrae.fr/content/download/295/2346?version=1",
  },
  allodoc: {
    name: "Raphaël Haumont bei Allo Docteurs, Mayonnaise und Schlagsahne",
    country: "Frankreich",
    link: "https://www.allodocteurs.fr/mayonnaise-et-chantilly-ratees-tout-nest-pas-perdu-32907.html",
  },
  emulsions: {
    name: "Académie de Versailles, Hotelfachschule, Emulgatoren",
    country: "Frankreich",
    link: "https://www.hotellerie-restauration.ac-versailles.fr/IMG/pdf/8-_fiche_d_analyse_technique_-_les_e_mulsifiants.pdf",
  },
  braisePro: {
    name: "Référentiel restauration collective, Schmoren",
    country: "Frankreich",
    link: "https://www.referentiel-restauration-collective.fr/braiser-restauration-collective/",
  },
  braise: {
    name: "Christina Blais bei Ricardo, Schmoren",
    country: "Kanada",
    link: "https://www.ricardocuisine.com/en/articles/food-chemistry/643-how-to-perfect-the-art-of-braising",
  },
  ferment: {
    name: "Landwirtschaftsamt Bodenseekreis, Gemüse fermentieren",
    country: "Amtlich",
    link: "https://www.bodenseekreis.de/fileadmin/03_umwelt_landnutzung/landwirtschaft/downloads/fachinfo_ernaehrung/br_Gemuese_fermentieren.pdf",
  },
  bzfe: {
    name: "Bundeszentrum für Ernährung, Gemüse fermentieren",
    country: "Amtlich",
    link: "https://www.bzfe.de/presse/pressemeldungen-archiv/gemuese-erntefrisch-fermentieren",
  },
  yeast: {
    name: "Universität Würzburg, Lockerer Teig",
    country: "Deutschland",
    link: "https://www.chemie.uni-wuerzburg.de/fileadmin/08010034/user_upload/Egg_Races/Lockerer_Teig.pdf",
  },
  yeastSwap: {
    name: "Utopia, Frische Hefe und Trockenhefe",
    country: "Deutschland",
    link: "https://utopia.de/ratgeber/trockenhefe-und-frische-hefe-unterschiede-und-wie-du-sie-ersetzt_164308",
  },
  dough: {
    name: "REWE, Fehler beim Hefeteig",
    country: "Deutschland",
    link: "https://www.rewe.de/ernaehrung/7-fehler-hefeteig/",
  },
  raising: {
    name: "Apotheken Umschau, Hefe oder Backpulver",
    country: "Deutschland",
    link: "https://www.apotheken-umschau.de/pflege/die-baecker-frage-hefe-oder-backpulver-827951.html",
  },
  pasta: {
    name: "Öko-Test, Nudeln kochen",
    country: "Deutschland",
    link: "https://www.oekotest.de/essen-trinken/Nudeln-kochen-5-Tipps-damit-die-perfekte-Pasta-gelingt_11684_1.html",
  },
  rescue: {
    name: "Öko-Test, Erste Hilfe bei Küchenpannen",
    country: "Deutschland",
    link: "https://www.oekotest.de/essen-trinken/Erste-Hilfe-bei-Kuechenpannen-So-retten-Sie-Braten-Sosse-und-Knoedel_12325_1.html",
  },
  seasoning: {
    name: "Verbraucherzentrale NRW, Misslungene Gerichte retten",
    country: "Deutschland",
    link: "https://www.verbraucherzentrale.nrw/unsere-lebensmittel/misslungene-gerichte-retten",
  },
  baking: {
    name: "Verbraucherzentrale, Backzutaten ersetzen",
    country: "Deutschland",
    link: "https://www.verbraucherzentrale.de/wissen/lebensmittel/lebensmittelproduktion/eier-mehl-zucker-butter-backzutaten-einfach-ersetzen-12366",
  },
  gels: textures.inbp,
  gelatine: textures.versailles,
  agar: textures.conso,
  pearls: textures.sosa,
  pearlsOil: textures.cambridge,
};

// Nur die Quellen, die eine Seite wirklich nennt, in fester Reihenfolge.
export const pick = (keys) => {
  const used = new Set(keys.flat());
  return Object.fromEntries(
    Object.entries(evidence).filter(([key]) => used.has(key)),
  );
};
