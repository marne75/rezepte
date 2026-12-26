// Baut die öffentliche Rezeptseite. Aufbau wie die Seite, deren Gerätewerte
// der Bosch-Converter am 25.12.2026 unverändert übernommen hat.
// Notizen und Quelle bleiben privat und kommen hier nicht vor.
import { deviceSentence, formatMinutes, formatSeconds } from "./modell.js";

export const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
// „<“ maskieren, damit kein Rezepttext das script-Element beenden kann.
const jsonForScript = (value) =>
  JSON.stringify(value, null, 2).replace(/</g, "\\u003c");

const isoDuration = (minutes) => `PT${minutes}M`;

export const ingredientLine = (item) =>
  [item.amount, item.name].filter(Boolean).join(" ") +
  (item.group ? ` (${item.group})` : "");

export function publicContent(recipe, withDevice) {
  const steps = recipe.steps.map((step, index) => {
    const device = withDevice ? step.device : null;
    const body =
      step.text && !/[.!?]$/.test(step.text) ? step.text + "." : step.text;
    return {
      title: step.title || `Schritt ${index + 1}`,
      text: [body, device && deviceSentence(device)].filter(Boolean).join(" "),
      device,
    };
  });
  return {
    title: recipe.title,
    description: recipe.description,
    category: recipe.category,
    servings: recipe.servings,
    servingsUnit: recipe.servingsUnit,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    ingredients: recipe.ingredients.map(ingredientLine),
    steps,
    photoId: recipe.photoId,
  };
}

// Kennung des veröffentlichten Inhalts: zeigt, ob das Rezept seit dem
// Hochladen geändert wurde und ob die Webseite schon den neuen Stand zeigt.
export async function fingerprint(recipe, withDevice) {
  const bytes = new TextEncoder().encode(
    JSON.stringify(publicContent(recipe, withDevice)),
  );
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)]
    .slice(0, 12)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function recipePage(recipe, { url, withDevice, mark, date }) {
  const content = publicContent(recipe, withDevice);
  const e = escapeHtml;
  const total = (content.prepMinutes ?? 0) + (content.cookMinutes ?? 0);
  const yieldText =
    content.servings && `${content.servings} ${content.servingsUnit}`;
  const usesDevice = content.steps.some((step) => step.device);
  const data = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: content.title,
    description: content.description || undefined,
    inLanguage: "de",
    image: content.photoId ? [url + "foto.jpg"] : undefined,
    author: { "@type": "Organization", name: "Rezeptwerkstatt" },
    datePublished: date,
    prepTime: content.prepMinutes
      ? isoDuration(content.prepMinutes)
      : undefined,
    cookTime: content.cookMinutes
      ? isoDuration(content.cookMinutes)
      : undefined,
    totalTime: total ? isoDuration(total) : undefined,
    recipeYield: yieldText ? [String(content.servings), yieldText] : undefined,
    recipeCategory: content.category,
    keywords: usesDevice ? "Cookit" : undefined,
    recipeIngredient: content.ingredients,
    recipeInstructions: content.steps.map((step, index) => ({
      "@type": "HowToStep",
      name: step.title,
      text: step.text || step.title,
      url: `${url}#schritt-${index + 1}`,
    })),
  };
  const facts = [
    yieldText,
    content.prepMinutes && `Vorbereitung ${formatMinutes(content.prepMinutes)}`,
    content.cookMinutes &&
      `Koch- und Backzeit ${formatMinutes(content.cookMinutes)}`,
  ].filter(Boolean);
  const cell = (label, value) =>
    `<div><dt>${label}</dt><dd>${e(value)}</dd></div>`;
  const deviceBox = (device) =>
    "<dl>" +
    cell("Werkzeug", device.tool) +
    (device.speed === null ? "" : cell("Stufe", device.speed)) +
    cell(
      "Temperatur",
      device.temperatureC === null ? "aus" : `${device.temperatureC} °C`,
    ) +
    (device.seconds === null
      ? ""
      : cell("Dauer", formatSeconds(device.seconds))) +
    "</dl>";
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="rezept-stand" content="${e(mark)}">
<link rel="canonical" href="${e(url)}">
<title>${e(content.title)}</title>
<meta name="description" content="${e(content.description)}">
<script type="application/ld+json">
${jsonForScript(data)}
</script>
<style>
body{font:1.05rem/1.6 system-ui,sans-serif;max-width:42rem;margin:0 auto;padding:1.5rem 1rem 3rem;color:#1b2723;background:#fff}
h1{line-height:1.2;margin:.8rem 0}h2{margin-top:2rem}h3{margin:0 0 .2rem}
img{width:100%;height:auto;border-radius:12px}
ol{padding-left:1.4rem}ol>li{margin-bottom:1.4rem}p{margin:.2rem 0 .6rem;overflow-wrap:anywhere}
dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(8rem,1fr));gap:.5rem;margin:0;background:#e6efea;border-radius:8px;padding:.7rem .9rem}
dt{font-size:.85rem;color:#3f574c}dd{margin:0;font-weight:600}
</style>
</head>
<body>
<article>
${content.photoId ? `<img src="foto.jpg" alt="${e(content.title)}">\n` : ""}<h1>${e(content.title)}</h1>
${content.description ? `<p>${e(content.description)}</p>\n` : ""}${facts.length ? `<p>${e(facts.join(" · "))}</p>\n` : ""}<h2>Zutaten</h2>
<ul>
${content.ingredients.map((line) => `<li>${e(line)}</li>`).join("\n")}
</ul>
<h2>Zubereitung</h2>
<ol>
${content.steps
  .map(
    (step, index) =>
      `<li id="schritt-${index + 1}"><h3>${e(step.title)}</h3>${step.text ? `<p>${e(step.text)}</p>` : ""}${step.device ? deviceBox(step.device) : ""}</li>`,
  )
  .join("\n")}
</ol>
</article>
</body>
</html>
`;
}
