// Lernrezepte: kleine Versuche, bei denen man sieht, warum etwas passiert.
// Gleiche Form wie die Techniken, dazu ein Vorschlag für eine Versuchsreihe.
import { techniques } from "./techniken.js";

const known = (id) => techniques.find((item) => item.id === id);
const step = (title, text, why, sign = "", device = null) => ({
  title,
  text,
  why,
  sign,
  device,
});

export const lessons = [
  {
    ...known("vinaigrette"),
    id: "emulsion",
    name: "Öl und Essig verbinden",
    short: "Emulsion, ohne Kochen",
    learn: "Was eine Emulsion zusammenhält und warum Senf dabei hilft.",
    experiment: {
      factor: "Senf",
      unit: "g",
      values: ["0", "4"],
      same: "30 ml Essig, 100 ml Öl, gleich lange und gleich kräftig geschlagen",
      question: "Wie lange dauert es, bis sich Öl und Essig wieder trennen?",
    },
  },
  {
    id: "sahne",
    name: "Sahne schlagen",
    short: "Schaum aus Fett und Luft",
    learn: "Wie Fett Luft festhält und warum Kälte dabei entscheidet.",
    about:
      "Beim Schlagen kommen Luftbläschen in die Sahne. Kaltes Fett legt sich darum und hält sie fest.",
    bosch: {
      full: true,
      text: "Zwillings-Rührbesen, Stufe 4, 1 bis 7 Minuten, 200 bis 800 ml. Bosch empfiehlt mindestens 35 % Fett.",
    },
    ingredients: [["400 ml", "Schlagsahne"]],
    steps: [
      step(
        "Kühlen",
        "Die Sahne mindestens 12 Stunden kühlen. Den Topf so kalt wie möglich verwenden.",
        "Warmes Fett ist zu weich, um die Bläschen zu halten.",
        "Die Sahne hat 5 bis 7 °C.",
      ),
      step(
        "Schlagen",
        "Die Sahne schlagen und dabei durch den Deckel zusehen.",
        "Schlägst du zu lange, verklumpt das Fett, und es wird Butter.",
        "Der Klang ändert sich, und der Rührbesen hinterlässt deutliche Spuren. Stoppe dann.",
        "Sahne schlagen",
      ),
    ],
    hints: ["Ultrahocherhitzte Sahne braucht laut Bosch länger als frische."],
    sources: ["handbook", "allodoc"],
    category: "Dessert",
    experiment: {
      factor: "Fettgehalt",
      unit: "%",
      values: ["30", "35"],
      same: "400 ml, gleich lange gekühlt, Zwillings-Rührbesen, Stufe 4",
      question:
        "Wie viele Minuten braucht die Sahne, und wie fest ist sie nach einer Stunde?",
    },
  },
  {
    id: "gelee",
    name: "Gelee in drei Festigkeiten",
    short: "Agar-Agar verstehen",
    learn: "Wie wenig Agar-Agar reicht und wie stark ein Gramm mehr wirkt.",
    about:
      "Agar-Agar bildet beim Abkühlen ein feines Netz, das Wasser festhält. Mehr Agar macht das Netz dichter.",
    bosch: {
      full: false,
      text: "Rühren und Aufkochen kann der Cookit übernehmen. Eine Einstellung dafür nennt das Handbuch nicht.",
    },
    ingredients: [
      ["500 ml", "Fruchtsaft, nicht zu sauer"],
      ["2 g", "Agar-Agar"],
    ],
    steps: [
      step(
        "Einrühren",
        "Agar-Agar in den kalten Saft rühren.",
        "Im kalten Saft verteilt sich das Pulver, bevor es quillt. In heißem Saft klumpt es leicht.",
      ),
      step(
        "Aufkochen",
        "Unter Rühren aufkochen und 1 bis 2 Minuten kochen lassen.",
        "Agar-Agar löst sich erst beim Kochen. Sonst wird das Gelee nicht fest.",
        "Der Saft ist wieder klar, und du siehst keine Körnchen mehr.",
      ),
      step(
        "Abkühlen",
        "In kleine Formen gießen und abkühlen lassen.",
        "Ab etwa 36 °C wird es fest, auch ohne Kühlschrank.",
        "Die Oberfläche wackelt, fließt aber nicht mehr.",
      ),
    ],
    hints: [
      "So kleine Mengen misst nur eine Feinwaage genau. Die Waage im Cookit ist unter 5 g ungenau.",
      "Viel Säure schwächt das Gelee. Nicht einfrieren, es verliert sonst Wasser.",
    ],
    sources: ["agar", "gels", "gelatine", "handbook"],
    category: "Dessert",
    experiment: {
      factor: "Agar-Agar",
      unit: "g je Liter",
      values: ["2", "4", "6"],
      same: "Derselbe Saft, 2 Minuten gekocht, gleich lange gekühlt",
      question: "Welches Gelee ist am angenehmsten im Mund?",
    },
  },
  {
    id: "perlen",
    name: "Perlen in kaltem Öl",
    short: "Einstieg in die Molekularküche",
    learn: "Warum Tropfen rund werden und in der Kälte sofort fest.",
    about:
      "Öl und Wasser mischen sich nicht. Deshalb zieht sich ein Tropfen im Öl zur Kugel zusammen und erstarrt so.",
    bosch: {
      full: false,
      text: "Rühren und Aufkochen kann der Cookit übernehmen. Eine Einstellung dafür nennt das Handbuch nicht.",
    },
    ingredients: [
      ["100 ml", "Balsamico oder Sirup"],
      ["1,5 g", "Agar-Agar"],
      ["1 hohes Glas", "neutrales Öl"],
    ],
    steps: [
      step(
        "Öl kühlen",
        "Das Glas mit Öl mindestens 30 Minuten ins Gefrierfach stellen.",
        "Die Tropfen müssen beim Sinken fest werden. Warmes Öl kühlt sie nicht schnell genug.",
        "Das Öl ist sehr kalt, aber noch flüssig.",
      ),
      step(
        "Aufkochen",
        "Agar-Agar in den Balsamico rühren und unter Rühren aufkochen.",
        "Agar-Agar löst sich erst beim Kochen.",
      ),
      step(
        "Tropfen",
        "Auf 50 bis 55 °C abkühlen lassen und mit einer Spritze ins kalte Öl tropfen.",
        "Heißer wärmt es das Öl auf, kälter wird es schon in der Spritze fest.",
        "Die Tropfen sinken langsam und bleiben rund.",
      ),
      step(
        "Abspülen",
        "Nach ein paar Minuten absieben und mit Wasser abspülen.",
        "Das Wasser nimmt das Öl von der Oberfläche. Das Öl kannst du weiter verwenden.",
      ),
    ],
    hints: ["Wiege das Agar-Agar mit einer Feinwaage ab."],
    sources: ["pearlsOil", "gels"],
    category: "Sonstiges",
    experiment: {
      factor: "Kühlzeit des Öls",
      unit: "Minuten",
      values: ["30", "60"],
      same: "15 g Agar-Agar je Liter, Tropfen bei 50 bis 55 °C",
      question: "Bei welcher Zeit werden die Perlen am rundesten?",
    },
  },
  {
    id: "ei",
    name: "Ein Ei, drei Temperaturen",
    short: "Der Klassiker zum Niedrigtemperaturgaren",
    learn: "Dass die Temperatur die Konsistenz bestimmt, nicht nur die Zeit.",
    about:
      "Eiweiß und Eigelb werden bei verschiedenen Temperaturen fest. Ein paar Grad machen deshalb einen großen Unterschied.",
    bosch: {
      full: false,
      text: "Beim Sous-vide lässt sich die Temperatur von 40 bis 95 °C in Schritten von 1 Grad einstellen. Das Handbuch beschreibt das nur für Vakuumbeutel. Eier in der Schale kocht es im Dampfgareinsatz bei 99 °C: 15 bis 17 Minuten für weiche, 18 bis 21 für harte. 65 °C sind also nicht von Bosch belegt.",
    },
    ingredients: [["3", "Eier, sehr frisch"]],
    steps: [
      step(
        "Wasser vorwärmen",
        "Wasser auf 65 °C bringen, sodass die Eier ganz bedeckt sein werden.",
        "Das Ei nimmt langsam die Temperatur des Wassers an, nicht mehr. Deshalb kann es kaum übergaren.",
        "Ein Thermometer zeigt 65 °C.",
      ),
      step(
        "Garen",
        "Die Eier in den Dampfgareinsatz oder mit einem Löffel vorsichtig ins Wasser legen und 50 Minuten bei 65 °C garen.",
        "Der erste Teil des Eiweißes wird ab 61 °C fest. Das Eigelb folgt erst zwischen 65 und 70 °C.",
      ),
      step(
        "Aufschlagen",
        "Kurz in kaltes Wasser legen, aufschlagen und gleich essen.",
        "Das kalte Wasser stoppt das Garen.",
        "Bei 65 °C ist das Eigelb dickflüssig, bei 67 °C cremig wie eine Salbe.",
      ),
    ],
    hints: [
      "Schwangere, kleine Kinder, Ältere und Kranke sollten nur Eier essen, bei denen Eiweiß und Eigelb ganz fest sind.",
      "Nicht aufheben, sondern sofort essen.",
    ],
    sources: ["eggScience", "eggSchool", "eggSafety", "handbook"],
    category: "Frühstück",
    experiment: {
      factor: "Temperatur",
      unit: "°C",
      values: ["65", "67", "70"],
      same: "Gleich große Eier aus dem Kühlschrank, 50 Minuten im Wasser",
      question: "Welches Eigelb magst du am liebsten?",
    },
  },
];
