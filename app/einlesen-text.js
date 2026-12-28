// Liest ein Rezept aus Text: Antwort einer KI, Rezeptdaten einer Webseite
// (schema.org) oder kopierter Fließtext. Das Ergebnis ist immer ein Entwurf,
// den der Nutzer prüft. Alles hier gilt als fremde Eingabe.
import {
  categories,
  emptyIngredient,
  emptyRecipe,
  emptyStep,
  parseIngredient,
  parseIngredients,
  parseSteps,
  readRecipe,
  safeLink,
  temperatureRange,
  tools,
} from "./modell.js";
import { suggestions, suggestionText } from "./vorschlaege.js";

const string = (value) =>
  typeof value === "string" || typeof value === "number"
    ? String(value).trim()
    : "";
const entities = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  nbsp: " ",
  apos: "'",
};
export const plain = (value) =>
  string(value)
    .replace(/<\/(?:p|li|div|h\d)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&#(\d{1,6});/g, (_, code) =>
      Number(code) <= 0x10ffff ? String.fromCodePoint(Number(code)) : "",
    )
    .replace(/&(amp|lt|gt|quot|nbsp|apos);/g, (_, name) => entities[name])
    .replace(/[ \t\u00a0]+/g, " ")
    .trim();
const list = (value) =>
  Array.isArray(value)
    ? value
    : value === undefined || value === null
      ? []
      : [value];
const count = (value, max) => {
  const number =
    typeof value === "number"
      ? value
      : Number(
          string(value)
            .match(/\d+(?:[.,]\d+)?/)?.[0]
            .replace(",", "."),
        );
  return Number.isFinite(number) && number > 0 && number <= max ? number : null;
};
const finish = (parts) => readRecipe({ ...emptyRecipe(), ...parts });

function category(value) {
  const text = list(value).map(string).join(" ").toLowerCase();
  if (!text) return "Sonstiges";
  const exact = categories.find((name) => name.toLowerCase() === text);
  if (exact) return exact;
  const words = [
    ["Suppe", /suppe|eintopf/],
    ["Salat", /salat/],
    [
      "Kuchen & Gebäck",
      /kuchen|torte|gebäck|plätzchen|kekse|muffin|(?<!ge)backen/,
    ],
    ["Brot", /brot|brötchen/],
    ["Dessert", /dessert|nachtisch|nachspeise|beereis|(?<!r)eis\b/],
    ["Frühstück", /frühstück/],
    ["Soße & Dip", /soße|sauce|dip|aufstrich/],
    ["Getränk", /getränk|smoothie|drink/],
    ["Beilage", /beilage/],
    ["Hauptgericht", /haupt/],
  ];
  return words.find(([, word]) => word.test(text))?.[0] ?? "Sonstiges";
}

// ---------- Antwort einer KI ----------
function fromAnswer(data) {
  return finish({
    title: plain(data.titel),
    description: plain(data.beschreibung),
    category: category(data.kategorie),
    servings: count(data.portionen, 999),
    servingsUnit: plain(data.einheit) || "Portionen",
    prepMinutes: count(data.vorbereitung_min, 9999),
    cookMinutes: count(data.garzeit_min, 9999),
    source: plain(data.quelle),
    ingredients: list(data.zutaten).map((item) =>
      item && typeof item === "object"
        ? {
            ...emptyIngredient(plain(item.gruppe)),
            amount: plain(item.menge),
            name: plain(item.name),
          }
        : { ...emptyIngredient(), ...parseIngredient(plain(item)) },
    ),
    steps: list(data.schritte).map((item) => {
      if (!item || typeof item !== "object")
        return { ...emptyStep(), text: plain(item) };
      const { cookit } = item;
      return {
        ...emptyStep(),
        title: plain(item.titel),
        text: plain(item.text),
        device:
          cookit && typeof cookit === "object"
            ? {
                tool: cookit.werkzeug,
                speed: count(cookit.stufe, 999),
                temperatureC: count(cookit.temperatur, 999),
                seconds: count(cookit.sekunden, 999999),
              }
            : null,
      };
    }),
  });
}

// ---------- schema.org ----------
const isRecipe = (value) => list(value?.["@type"]).includes("Recipe");
function findRecipe(data, depth = 0) {
  if (!data || typeof data !== "object" || depth > 6) return null;
  if (isRecipe(data)) return data;
  for (const value of Array.isArray(data)
    ? data
    : [data["@graph"], data.mainEntity, data.mainEntityOfPage]) {
    const found = findRecipe(value, depth + 1);
    if (found) return found;
  }
  return null;
}
function isoMinutes(value) {
  const match = string(value).match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/,
  );
  if (!match) return null;
  const [, days = 0, hours = 0, minutes = 0] = match;
  return count(
    Number(days) * 1440 + Number(hours) * 60 + Number(minutes),
    9999,
  );
}
function schemaSteps(value) {
  return list(value).flatMap((item) => {
    if (typeof item === "string") return parseSteps(plain(item));
    if (!item || typeof item !== "object") return [];
    if (item.itemListElement) return schemaSteps(item.itemListElement);
    const text = plain(item.text);
    const title = plain(item.name);
    // Viele Seiten wiederholen im Namen nur den Anfang des Textes.
    const repeats = text.startsWith(title.replace(/(?:\.{3}|…)$/, ""));
    return text || title
      ? [{ ...emptyStep(), title: repeats ? "" : title, text: text || title }]
      : [];
  });
}
function fromSchema(data) {
  const yields = list(data.recipeYield).map(string);
  const unit = yields
    .map((value) => value.match(/\d+\s+([\p{L} ]{2,40})$/u)?.[1])
    .find(Boolean);
  const total = isoMinutes(data.totalTime);
  const prep = isoMinutes(data.prepTime);
  const cook = isoMinutes(data.cookTime);
  return finish({
    title: plain(data.name),
    description: plain(data.description),
    category: category([data.recipeCategory, data.keywords].flat()),
    servings: count(yields[0], 999),
    servingsUnit: unit ?? "Portionen",
    prepMinutes: prep ?? (cook ? null : total),
    cookMinutes: cook ?? (prep && total > prep ? total - prep : null),
    source: safeLink(data.url) ?? "",
    ingredients: list(data.recipeIngredient ?? data.ingredients).map(
      (line) => ({
        ...emptyIngredient(),
        ...parseIngredient(plain(line)),
      }),
    ),
    steps: schemaSteps(data.recipeInstructions),
  });
}

// ---------- Fließtext ----------
const ingredientHeading =
  /^(?:(?:die\s+)?zutaten(?:liste)?(?:\s+(?:für|pro)\b.*)?|(?:das|was)\s+(?:brauchst du|du brauchst|braucht ihr|ihr braucht)(?:\s+(?:für|dafür)\b.*)?|du brauchst)\s*:?$/i;
const stepHeading =
  /^(?:die\s+)?(?:zubereitung(?:sschritte)?|anleitung|arbeitsschritte|so (?:geht|wird)(?:(?:'|’)?s|\s+es)|vorgehensweise)(?:\s+.{0,40})?\s*:?$/i;
const endHeading =
  /^(?:kommentare|nährwerte?|nährwertangaben|weitere rezepte|ähnliche rezepte|das könnte|bewertungen|newsletter|mehr rezepte|rezept (?:drucken|teilen|bewerten)|verfasser|video|passende)\b/i;
const noise =
  /^(?:[-+−]|\d+|portionen?|personen|umrechnen|speichern|drucken|teilen|anzeige|werbung|einkaufsliste|zutaten (?:kaufen|bestellen).*|auf die einkaufsliste|zur einkaufsliste.*|foto:.*|bild:.*)$/i;
const amountOnly =
  /^(?:(?:ca\.?|etwa)\s*)?(?:\d+(?:[.,/]\d+)?|[½¼¾⅓⅔⅛])\s*[½¼¾⅓⅔⅛]?(?:\s*(?:-|–)\s*\d+)?\s*(?:kg|g|ml|cl|l|Liter|EL|TL|Prisen?|Stück|Stk\.?|Bund|Zehen?|Pck\.?|Dosen?|Becher|Msp\.?)?$|^(?:etwas|n\. ?B\.|Prise|evtl\.)$/;

function minutesAfter(text, label) {
  const match = text.match(
    new RegExp(
      `(?:${label})[^\\d\\n]{0,25}\\n?\\s*(?:(\\d+)\\s*(?:Std|Stunden?|h)\\.?)?\\s*(?:(\\d+)\\s*(?:Min|Minuten))?`,
      "i",
    ),
  );
  return match
    ? count(Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0), 9999)
    : null;
}

function joinAmounts(all) {
  const lines = all.filter((line) => !noise.test(line) || /^\d+$/.test(line));
  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const next = lines[i + 1];
    const startsNew =
      !next || /^[\d½¼¾⅓⅔⅛]/.test(next) || amountOnly.test(next);
    // Manche Seiten kopieren Menge und Zutat in getrennte Zeilen.
    if (amountOnly.test(lines[i]) && !startsNew)
      result.push(`${lines[i]} ${lines[++i]}`);
    // Eine Zahl allein ist der Portionenzähler der Seite.
    else if (!/^\d+$/.test(lines[i])) result.push(lines[i]);
  }
  return result;
}

// „20 Minuten kochen“ und „4 Portionen“ beginnen mit einer Zahl, sind aber
// keine Zutaten.
const notFood =
  /^(?:ca\.?\s*|etwa\s+)?[\d.,–-]+\s*(?:(?:min|std|stunde|sek|tag|portion|person|stücke?$|uhr|kcal|kj|sterne|bewertung|kommentar)|°)/i;
const isFoodLine = (line) =>
  line.length <= 80 &&
  !notFood.test(line) &&
  !/[.!?]$/.test(line) &&
  parseIngredient(line).amount !== "";
// „Salz“ oder „Für den Teig:“ dürfen zwischen und nach Zutaten stehen.
// „Zwiebeln hacken“ ist dagegen schon ein Schritt.
const isShortLine = (line) =>
  line.length <= 40 &&
  !/[.!?]$|\s\p{Ll}+(?:en|ern|eln)$|^(?:schritt\s*)?\d{1,2}[.)]\s/u.test(
    line,
  ) &&
  !stepHeading.test(line);

// Findet ohne Überschrift den längsten Block aus Mengenzeilen. Weniger als
// zwei sind zu unsicher.
function findFoodBlock(lines) {
  let best = null;
  for (let i = 0; i < lines.length; i++) {
    if (!isFoodLine(lines[i])) continue;
    let end = i;
    let count = 0;
    let j = i;
    for (; j < lines.length; j++) {
      if (!lines[j]) continue;
      if (isFoodLine(lines[j])) count++;
      else if (!isShortLine(lines[j])) break;
      end = j;
    }
    // Nach der letzten Menge gehört nur direkt Anschließendes dazu.
    const lastFood = lines.slice(i, end + 1).findLastIndex(isFoodLine) + i;
    const gap = lines.findIndex((line, at) => at > lastFood && !line);
    if (gap !== -1 && gap <= end) end = gap - 1;
    // „Für den Teig:“ direkt darüber ist die erste Gruppe.
    const start = /^.{1,40}:$/.test(lines[i - 1] ?? "") ? i - 1 : i;
    if (count >= 2 && count > (best?.count ?? 0)) best = { start, end, count };
    i = j;
  }
  return best;
}

// Zeichen aus Markdown und „Zutaten: Mehl, Eier“ in einer Zeile auflösen.
const cleanLine = (line) =>
  line
    .replace(/[\t\u00a0 ]+/g, " ")
    .replace(/\*\*|__|^\s*#{1,6}\s+/g, "")
    .trim();
function splitInline(line) {
  const match = line.match(
    /^(zutaten[^:]{0,40}|zubereitung|anleitung):\s+(.+)$/i,
  );
  if (!match) return [line];
  const [, heading, rest] = match;
  return /^zutaten/i.test(heading)
    ? [heading, ...rest.split(/[,;](?!\d)\s*(?![^(]*\))/)]
    : [heading, rest];
}

function fromText(text) {
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .map(cleanLine)
    .flatMap(splitInline)
    .map((line) => line.trim());
  const start = lines.findIndex((line) => ingredientHeading.test(line));
  const steps = lines.findIndex(
    (line, index) => index > start && stepHeading.test(line),
  );
  // Fehlt eine Überschrift, entscheiden die Zeilen mit Mengen.
  const guessed = start === -1 || steps === -1;
  const from = start + 1;
  const block =
    guessed &&
    findFoodBlock(lines.slice(from, steps === -1 ? lines.length : steps));
  const foodFrom = block ? from + block.start : from;
  const foodTo = block
    ? from + block.end + 1
    : steps === -1
      ? lines.length
      : steps;
  const bodyFrom = steps === -1 ? foodTo : steps + 1;
  const link = text.match(/https?:\/\/[^\s<>"]+/)?.[0];
  const isTitle = (line) =>
    line.length > 2 &&
    line.length < 120 &&
    !noise.test(line) &&
    !/^https?:/.test(line);
  const titleTo = start !== -1 ? start : block ? foodFrom : 1;
  const head = lines.slice(0, titleTo).filter(isTitle);
  const ingredientLines =
    start === -1 && !block
      ? []
      : joinAmounts(lines.slice(foodFrom, foodTo).filter(Boolean));
  let body = lines.slice(bodyFrom);
  const end = body.findIndex((line) => endHeading.test(line));
  if (end !== -1) body = body.slice(0, end);
  body = body.filter(
    (line) => !line || !noise.test(line) || /^\d+$/.test(line),
  );
  // „1“ allein in einer Zeile ist eine Schrittnummer, die zum Text gehört.
  body = body.join("\n").replace(/^(\d{1,2})\n+(?=\S)/gm, "$1. ");
  const yields = text.match(
    /(\d{1,3})\s*(Portionen|Personen|Stücke?|Gläser|Brötchen)/i,
  );
  const known = !guessed || (Boolean(block) && body.trim() !== "");
  return {
    known,
    guessed,
    recipe: finish({
      title: (head[0] ?? "").replace(/^rezept(?:\s+für)?:?\s+/i, ""),
      category: category(head[0]),
      servings: yields ? count(yields[1], 999) : null,
      servingsUnit:
        yields && !/person/i.test(yields[2]) ? yields[2] : "Portionen",
      prepMinutes: minutesAfter(
        text,
        "Arbeitszeit|Vorbereitung(?:szeit)?|Zubereitungszeit",
      ),
      cookMinutes: minutesAfter(
        text,
        "Koch-/Backzeit|Kochzeit|Backzeit|Garzeit",
      ),
      source: safeLink(link) ?? "",
      ingredients: parseIngredients(ingredientLines.join("\n")),
      steps: known ? parseSteps(body) : [],
      // Nichts wegwerfen, was nicht zugeordnet werden konnte.
      notes: known && !guessed ? "" : text.trim(),
    }),
  };
}

function findJson(text) {
  const from = text.search(/[[{]/);
  const to = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  if (from === -1 || to < from) return null;
  try {
    return JSON.parse(text.slice(from, to + 1));
  } catch {
    return null;
  }
}

// Liefert { recipe, kind } mit kind „ki“, „webseite“, „text“, „vermutet“ oder „unklar“.
export function readImport(text) {
  const data = findJson(text);
  if (data) {
    const schema = findRecipe(data);
    if (schema) return { recipe: fromSchema(schema), kind: "webseite" };
    const answer = Array.isArray(data) ? data[0] : data;
    if (answer?.titel && (answer.zutaten || answer.schritte))
      return { recipe: fromAnswer(answer), kind: "ki" };
  }
  const { recipe, known, guessed } = fromText(text);
  return { recipe, kind: !known ? "unklar" : guessed ? "vermutet" : "text" };
}

export const isOnlyLink = (text) => /^https?:\/\/\S+$/.test(text.trim());

// Auftrag für eine KI der eigenen Wahl. Enthält die Gerätegrenzen und die
// Handbuchwerte, damit sie keine Einstellungen erfinden muss.
export function aiPrompt(link = "") {
  const source = link
    ? `Das Rezept steht hier: ${link}`
    : "Das Rezept ist auf dem Foto oder im Text, den ich dir mitschicke.";
  return `Übertrage ein Rezept für meine Rezeptsammlung und den Bosch Cookit. ${source}

Regeln:
- Ändere keine Mengen und lass nichts weg. Was du nicht lesen kannst, schreibst du als „[unlesbar]“.
- Wenn du die Seite nicht öffnen kannst, sag das und erfinde kein Rezept.
- Formuliere Beschreibung und Schritte in eigenen, kurzen deutschen Sätzen. Nenne im Schritt die Mengen, die hineinkommen.
- „cookit“ füllst du nur für Schritte aus, die im Cookit-Topf stattfinden. Sonst null. Backofen, Pfanne und Handarbeit sind null.
- Werkzeuge und Stufen: ${tools.map((tool) => (tool.max === null ? tool.name + " (Stufe null)" : `${tool.name} (${tool.min} bis ${tool.max})`)).join(", ")}.
- Temperatur: ${temperatureRange.min} bis ${temperatureRange.max} °C oder null. Zeit in Sekunden oder null.
- Nimm die Werte aus dem Bosch-Handbuch, wenn der Schritt passt, mit der kürzeren Zeit:
${suggestions.map((item) => `  ${item.subject}: ${suggestionText(item)} (${item.scope})`).join("\n")}
- Passt keine Zeile und bist du unsicher, setze cookit auf null, statt zu raten.

Antworte nur mit JSON in genau dieser Form:
{"titel":"","beschreibung":"","kategorie":"${categories.join(" | ")}","portionen":4,"einheit":"Portionen","vorbereitung_min":null,"garzeit_min":null,"quelle":"","zutaten":[{"gruppe":"","menge":"200 g","name":"Mehl"}],"schritte":[{"titel":"","text":"","cookit":{"werkzeug":"Universalmesser","stufe":12,"temperatur":null,"sekunden":120}}]}`;
}

// Lesezeichen für das Notebook: holt die Rezeptdaten der offenen Seite und
// öffnet damit die App. Es läuft nur auf Klick und nur auf der Seite selbst.
export function bookmarklet(appUrl) {
  const code = `(()=>{const f=(d,n)=>{if(!d||typeof d!="object"||n>6)return null;if([].concat(d["@type"]).includes("Recipe"))return d;for(const v of Array.isArray(d)?d:[d["@graph"],d.mainEntity,d.mainEntityOfPage]){const r=f(v,n+1);if(r)return r}return null};let r=null;for(const s of document.querySelectorAll('script[type="application/ld+json"]')){try{r=r||f(JSON.parse(s.textContent),0)}catch(e){}}if(!r){alert("Auf dieser Seite wurden keine Rezeptdaten gefunden. Kopiere den Text und f\\u00fcge ihn in der App ein.");return}const o={"@type":"Recipe",url:location.href};for(const k of ["name","description","recipeYield","recipeCategory","prepTime","cookTime","totalTime","recipeIngredient","recipeInstructions"])o[k]=r[k];open(${JSON.stringify(appUrl)}+"#/einlesen/"+encodeURIComponent(JSON.stringify(o)))})()`;
  return "javascript:" + encodeURIComponent(code);
}
