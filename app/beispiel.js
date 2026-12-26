// Der Orangen-Polenta-Kuchen, mit dem der Weg über den Bosch-Converter am
// 25.12.2026 geprüft wurde.
import { emptyRecipe, emptyStep, newId, parseIngredients } from "./modell.js";

const step = (title, text, device = null) => ({
  ...emptyStep(),
  title,
  text,
  device,
});

export function exampleRecipe(photoId) {
  return {
    ...emptyRecipe(),
    id: newId(),
    title: "Orangen-Polenta-Kuchen",
    description:
      "Saftiger Kuchen mit Mandeln, Polenta und Orangensirup. Der Teig wird im Cookit gerührt und im Backofen gebacken.",
    category: "Kuchen & Gebäck",
    servings: 12,
    servingsUnit: "Stücke",
    prepMinutes: 20,
    cookMinutes: 45,
    photoId,
    ingredients: parseIngredients(`Teig:
200 g weiche Butter
200 g feiner Zucker
2 Bio-Orangen, davon die abgeriebene Schale
200 g gemahlene Mandeln
100 g feine Polenta (Maisgrieß)
1 ½ TL Backpulver
¼ TL Salz
3 Eier (Größe M, zimmerwarm)
2 EL Orangensaft
1 TL Orangenblütenwasser
Sirup:
100 ml frisch gepresster Orangensaft
50 g Zucker
½ TL Orangenblütenwasser`),
    steps: [
      step(
        "Backofen und Form vorbereiten",
        "Den Backofen auf 180 °C Ober-/Unterhitze vorheizen. Den Boden einer Springform (22 bis 24 cm Durchmesser) mit Backpapier auslegen und den Rand leicht einfetten.",
      ),
      step(
        "Teig rühren",
        "Universalmesser einsetzen. 200 g weiche Butter in Stücken, 200 g Zucker, die Orangenschale, 200 g gemahlene Mandeln, 100 g Polenta, 1 ½ TL Backpulver, ¼ TL Salz, 3 Eier, 2 EL Orangensaft und 1 TL Orangenblütenwasser in den Topf geben. Deckel schließen und Messbecher einsetzen.",
        {
          tool: "Universalmesser",
          speed: 12,
          temperatureC: null,
          seconds: 120,
        },
      ),
      step(
        "Teig prüfen",
        "Das Universalmesser entnehmen und den Teig mit dem Spatel vom Topfrand lösen. Butterstücke, die noch sichtbar sind, mit dem Spatel unterrühren.",
      ),
      step(
        "Kuchen backen",
        "Den Teig in die Springform füllen und glatt streichen. Im Backofen bei 180 °C Ober-/Unterhitze 45 Minuten goldbraun backen. Am Holzstäbchen darf kein flüssiger Teig mehr haften, sonst weitere 5 Minuten backen.",
      ),
      step(
        "Sirup kochen",
        "Während der Kuchen backt, 100 ml Orangensaft und 50 g Zucker in einem kleinen Topf auf dem Herd aufkochen und 3 Minuten leicht köcheln lassen, bis sich der Zucker gelöst hat. Vom Herd nehmen und ½ TL Orangenblütenwasser einrühren.",
      ),
      step(
        "Kuchen tränken",
        "Den heißen Kuchen in der Form mehrfach mit einem Holzstäbchen einstechen und den warmen Sirup langsam darüberträufeln. Den Kuchen in der Form vollständig abkühlen lassen.",
      ),
    ],
  };
}
