// Prüfung vor dem Hochladen: Was der Bosch-Converter raten müsste oder was
// sich widerspricht. Das sind Hinweise; gesperrt wird nur, was der Cookit nach
// dem Handbuch nicht kann (deviceIssues in modell.js).
import { formatSeconds } from "./modell.js";
import { suggest, suggestionText } from "./vorschlaege.js";

const elsewhere =
  /backofen|\bofen\b|auf dem herd|pfanne|kühlschrank|kühl stellen|\bgrill|mikrowelle|von hand|mit der hand/;
const heating =
  /koch(?:en|t)?\b|dünst|garen|anbrat|anschwitz|erhitz|erwärm|schmelz|simmer|pochier|blanchier|aufkoch|andünst|röst/;
const working =
  /zerklein|pürier|\brühren|verrühr|unterrühr|\bmix|knet|aufschlag|steif schlagen|raspel|hobel/;
const animal =
  /fleisch|hähnchen|huhn|hühn|pute|geflügel|\bente|schwein|rind|lamm|kalb|hack|fisch|lachs|kabeljau|garnele/;

const unitSeconds = (unit) =>
  /^st/i.test(unit) ? 3600 : /^m/i.test(unit) ? 60 : 1;
function timeRanges(text) {
  const pattern =
    /(\d+)(?:\s*(?:-|–|bis)\s*(\d+))?\s*(Std\.?|Stunden?|Min\.?|Minuten?|Sek\.?|Sekunden?)(?![\p{L}])/giu;
  return [...text.matchAll(pattern)].map(([, from, to, unit]) => [
    Number(from) * unitSeconds(unit),
    Number(to ?? from) * unitSeconds(unit),
  ]);
}
const numbers = (text, pattern) =>
  [...text.matchAll(pattern)].map((match) => [
    Number(match[1]),
    Number(match[2] ?? match[1]),
  ]);
const outside = (value, ranges) =>
  ranges.length > 0 &&
  !ranges.some(([from, to]) => value >= from && value <= to);

export function stepWarnings(step) {
  const text = `${step.title}. ${step.text}`.toLowerCase();
  const { device } = step;
  const other = elsewhere.test(text);
  if (!device)
    return !other && (heating.test(text) || working.test(text))
      ? [
          "Hier fehlt die Cookit-Einstellung. Werkzeug, Stufe, Temperatur und Zeit wählt dann die Bosch-App.",
        ]
      : [];
  const warnings = [];
  const without = device.tool === "Ohne Werkzeug";
  if (!without && device.speed === null) warnings.push("Die Stufe fehlt.");
  if (device.seconds === null) warnings.push("Die Dauer fehlt.");
  const heats = !other && heating.test(text);
  if (device.temperatureC === null && heats)
    warnings.push("Im Text wird erhitzt, aber die Temperatur ist aus.");

  if (!other) {
    const degrees = numbers(
      text,
      /(\d{2,3})(?:\s*(?:-|–|bis)\s*(\d{2,3}))?\s*(?:°\s*c?|grad)/g,
    );
    if (device.temperatureC !== null && outside(device.temperatureC, degrees))
      warnings.push(
        `Im Text steht eine andere Temperatur als in der Einstellung (${device.temperatureC} °C).`,
      );
    const speeds = numbers(
      text,
      /stufe\s*(\d{1,2})(?:\s*(?:-|–|bis)\s*(\d{1,2}))?/g,
    );
    if (device.speed !== null && outside(device.speed, speeds))
      warnings.push(
        `Im Text steht eine andere Stufe als in der Einstellung (Stufe ${device.speed}).`,
      );
    if (device.seconds !== null && outside(device.seconds, timeRanges(text)))
      warnings.push(
        `Im Text steht eine andere Zeit als in der Einstellung (${formatSeconds(device.seconds)}).`,
      );
  }

  // Nur bei eindeutigem Handbuchtreffer vergleichen, nie raten.
  const found = suggest(step);
  if (found.length === 1 && found[0].device.tool !== device.tool)
    warnings.push(
      `Für „${found[0].subject}“ nennt das Bosch-Handbuch: ${suggestionText(found[0])}.`,
    );
  if (
    device.temperatureC !== null &&
    device.temperatureC < 72 &&
    heats &&
    animal.test(text)
  )
    warnings.push(
      "Fleisch oder Fisch unter 72 °C: Sieh in der Tabelle „Sanft garen“ nach, für wen das geeignet ist.",
    );
  return warnings;
}

export const recipeWarnings = (recipe) =>
  recipe.steps.flatMap((step, index) =>
    stepWarnings(step).map((text) => ({ index, title: step.title, text })),
  );
