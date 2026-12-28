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
const numeral = new RegExp(
  `\\d+(?:[.,]\\d+)?\\s*${sign}|\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:[.,]\\d+)?|${sign}`,
  "g",
);

export function toNumber(value) {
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

function toText(number, fine) {
  if (fine) {
    // Küchenübliche Brüche für Löffel, Stück und Ähnliches.
    const whole = Math.floor(number + 1e-6);
    const rest = number - whole;
    for (const [text, value] of Object.entries(fractions))
      if (Math.abs(rest - value) < 0.02) return (whole || "") + text;
    const digits = number < 0.1 ? 2 : 1;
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
  return amount.replace(numeral, (value) => {
    const number = toNumber(value);
    return Number.isFinite(number) ? toText(number * factor, fine) : value;
  });
}
