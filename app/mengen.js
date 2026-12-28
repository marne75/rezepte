// Rechnet Mengenangaben wie „1 ½ TL“ oder „200–250 g“ um. Was keine Zahl
// enthält („etwas“, „Prise“), bleibt unverändert.
const fractions = {
  "½": 1 / 2,
  "¼": 1 / 4,
  "¾": 3 / 4,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "⅛": 1 / 8,
};
const sign = "[½¼¾⅓⅔⅛]";
// „1.000 g“ sind tausend Gramm, nicht eins.
const thousands = "\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?(?!\\d)";
const numeral = new RegExp(
  `${thousands}|\\d+(?:[.,]\\d+)?\\s*${sign}|\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:[.,]\\d+)?|${sign}`,
  "g",
);

const isThousands = new RegExp(`^${thousands}$`);
export function toNumber(value) {
  if (isThousands.test(value))
    return Number(value.replaceAll(".", "").replace(",", "."));
  const last = value.at(-1);
  if (fractions[last])
    return (
      (Number(value.slice(0, -1).trim().replace(",", ".")) || 0) +
      fractions[last]
    );
  const parts = value.split(/\s+/);
  const [top, bottom] = parts.at(-1).split("/");
  if (bottom)
    return (
      (parts.length > 1 ? Number(parts[0]) : 0) + Number(top) / Number(bottom)
    );
  return Number(value.replace(",", "."));
}

function toText(number, fine, precise) {
  if (fine) {
    // Küchenübliche Brüche für Löffel, Stück und Ähnliches.
    const whole = Math.floor(number + 1e-6);
    const rest = number - whole;
    for (const [text, value] of Object.entries(fractions))
      if (Math.abs(rest - value) < (precise ? 0.001 : 0.02))
        return (whole || "") + text;
    const digits = precise ? 3 : number < 0.1 ? 2 : 1;
    return number.toLocaleString("de-DE", { maximumFractionDigits: digits });
  }
  const digits = number < 10 ? 1 : 0;
  return number.toLocaleString("de-DE", {
    maximumFractionDigits: digits,
    useGrouping: false,
  });
}

export function scaleAmount(amount, factor) {
  if (factor === 1) return amount;
  const fine = !/(?:^|[\d\s½¼¾⅓⅔⅛])(?:g|ml|mg|cl)\b/.test(amount);
  // Bei Kilo und Liter wären gerundete Zehntel schon 50 g oder ml daneben.
  const precise = /(?:^|[\d\s½¼¾⅓⅔⅛])(?:kg|l|dl|liter)\b/i.test(amount);
  return amount.replace(numeral, (value) => {
    const number = toNumber(value);
    return Number.isFinite(number)
      ? toText(number * factor, fine, precise)
      : value;
  });
}

// Zeitangaben im Text als [von, bis] in Sekunden: „1,5 Stunden“, „20 bis
// 25 Min.“, „1 Stunde und 30 Minuten“ (eine Angabe) oder „eine halbe Stunde“.
const timeNumeral = `\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:[.,]\\d+)?\\s*${sign}|\\d+(?:[.,]\\d+)?|${sign}`;
const timePattern = new RegExp(
  `(?<![\\d.,/])(${timeNumeral})(?:\\s*(?:-|–|bis)\\s*(${timeNumeral}))?\\s*(Std\\.?|Stunden?|Min\\.?|Minuten?|Sek\\.?|Sekunden?)(?![\\p{L}])`,
  "giu",
);
const timeWords = [
  [/(?<!\p{L})(?:einer?\s+)?viertelstunde(?!\p{L})/giu, "15 Minuten"],
  [/(?<!\p{L})(?:einer?\s+)?dreiviertelstunde(?!\p{L})/giu, "45 Minuten"],
  [/(?<!\p{L})(?:einer?\s+)?halben?\s+stunde(?!\p{L})/giu, "30 Minuten"],
  [/(?<!\p{L})(?:anderthalb|eineinhalb)(?=\s+(?:stunden|minuten))/giu, "1,5"],
];
export function durations(text) {
  const plain = timeWords.reduce(
    (value, [word, number]) => value.replace(word, number),
    text,
  );
  const found = [];
  let last = null;
  for (const match of plain.matchAll(timePattern)) {
    const [whole, from, to, unit] = match;
    const seconds = /^st/i.test(unit) ? 3600 : /^m/i.test(unit) ? 60 : 1;
    const range = [from, to ?? from].map((value) =>
      Math.round(toNumber(value) * seconds),
    );
    const between = last && plain.slice(last.end, match.index);
    const joins =
      last &&
      !last.to &&
      !to &&
      seconds < last.seconds &&
      /^\s*(?:und\s*)?$/.test(between);
    if (joins)
      found[found.length - 1] = found
        .at(-1)
        .map((value, index) => value + range[index]);
    else found.push(range);
    last = { end: match.index + whole.length, seconds, to };
  }
  return found;
}
