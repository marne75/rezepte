// Menü zusammenstellen: Gerichte, Essenszeit, Zeitplan und Einkaufsliste.
import { availableNames, stockList } from "./bestand.js";
import {
  button,
  confirmDialog,
  dialog,
  field,
  h,
  icon,
  iconButton,
  notice,
} from "./dom.js";
import { changeItem, replaceItems } from "./einkauf.js";
import {
  clockTime,
  durationOf,
  isDay,
  isTime,
  menuLines,
  moveBefore,
  newDish,
  rinseMinutes,
  schedule,
  sortedMenus,
} from "./menue.js";
import { formatMinutes, newId } from "./modell.js";
import { inPantry } from "./vorrat.js";
import { storeDialog } from "./vorkochen-ansicht.js";
import { pickRecipe, readServings, servingsInput } from "./wochenansicht.js";
import { addDays, dayOf, formatDay } from "./wochenplan.js";

const listName = "menues";
const changeMenus = async (app, change) => {
  await app.store.changeList(change, listName);
  app.scheduleSync();
};
const dayAndTime = (menu) => `${formatDay(menu.day)}, ${menu.time} Uhr`;

export async function createMenu(app, recipe, title = "") {
  const id = newId();
  const now = new Date();
  // Nach 17 Uhr ist das Abendessen von heute meist schon gelaufen.
  const day = now.getHours() < 17 ? dayOf(now) : addDays(dayOf(now), 1);
  const menu = {
    title,
    day,
    time: "19:00",
    persons: 4,
    dishes: [],
    have: {},
    at: Date.now(),
    gone: false,
  };
  if (recipe) menu.dishes = [newDish(recipe, menu)];
  await changeMenus(app, (menus) => ({ ...menus, [id]: menu }));
  app.go(`#/menue/${id}`);
}

// Aus dem Rezept heraus: in ein kommendes oder ein neues Menü.
export async function menuDialog(app, recipe) {
  const coming = sortedMenus((await app.store.list(listName)).items).filter(
    (menu) => menu.day >= dayOf(),
  );
  if (!coming.length) return createMenu(app, recipe);
  const choice = await dialog("In ein Menü", (close) => [
    h(
      "div",
      { class: "rezeptwahl" },
      coming.map((menu) =>
        h(
          "button",
          { type: "button", onclick: () => close(menu) },
          `${menu.title || "Menü"} (${dayAndTime(menu)})`,
        ),
      ),
    ),
    h(
      "div",
      { class: "knopfreihe" },
      button("Abbrechen", () => close()),
      button("Neues Menü", () => close("neu"), { symbol: "plus" }),
    ),
  ]);
  if (!choice) return;
  if (choice === "neu") return createMenu(app, recipe);
  await changeMenus(app, (menus) =>
    changeItem(menus, choice.id, {
      dishes: [...menus[choice.id].dishes, newDish(recipe, menus[choice.id])],
    }),
  );
  app.go(`#/menue/${choice.id}`);
}

const dayNames = [
  "Am Essenstag",
  "Am Vortag",
  "2 Tage vorher",
  "3 Tage vorher",
];
const readyText = (dish) =>
  dish.days
    ? `fertig ${dish.days === 1 ? "am Vortag" : `${dish.days} Tage vorher`} um ${dish.readyAt} Uhr`
    : dish.before
      ? `fertig ${formatMinutes(dish.before)} vor dem Essen`
      : "fertig zum Essen";

function dishDialog(dish, recipe) {
  const count = servingsInput(dish.servings ?? recipe.servings);
  const days = h(
    "select",
    { value: String(dish.days), onchange: () => show() },
    dayNames.map((name, index) => h("option", { value: String(index) }, name)),
  );
  const steps = [0, 15, 30, 60, 120, 180, 240, 360];
  if (!steps.includes(dish.before)) steps.push(dish.before);
  const before = h(
    "select",
    { value: String(dish.before) },
    steps
      .sort((a, b) => a - b)
      .map((value) =>
        h(
          "option",
          { value: String(value) },
          value ? `${formatMinutes(value)} vorher` : "Genau zum Essen",
        ),
      ),
  );
  const at = h("input", { type: "time", value: dish.readyAt });
  const own = durationOf({ minutes: null }, recipe);
  const minutes = h("input", {
    type: "number",
    min: "1",
    max: "9999",
    inputmode: "numeric",
    value: dish.minutes ?? own ?? "",
  });
  const beforeField = field("Fertig", before);
  const atField = field("Fertig um", at);
  function show() {
    beforeField.hidden = days.value !== "0";
    atField.hidden = days.value === "0";
  }
  show();
  return dialog(recipe.title, (close) => [
    recipe.servings && field(recipe.servingsUnit, count),
    field("Wann machst du es?", days),
    beforeField,
    atField,
    field(
      "Dauer insgesamt (Min.)",
      minutes,
      own
        ? `Im Rezept stehen ${formatMinutes(own)}. Plane mehr ein, wenn du es ruhiger magst.`
        : "Im Rezept steht keine Zeit. Trage ein, wie lange du brauchst.",
    ),
    h(
      "div",
      { class: "knopfreihe" },
      button("Abbrechen", () => close()),
      button(
        "Speichern",
        () => {
          const total = Math.round(Number(minutes.value));
          close({
            servings: recipe.servings ? readServings(count) : dish.servings,
            days: Number(days.value),
            before: days.value === "0" ? Number(before.value) : 0,
            readyAt: isTime(at.value) ? at.value : dish.readyAt,
            minutes:
              total >= 1 && total <= 9999 && total !== own ? total : null,
          });
        },
        { kind: "haupt" },
      ),
    ),
  ]);
}

// Was kalt oder zimmerwarm wartet, braucht keinen Hinweis zum Warmhalten.
const waitsCold = new Set([
  "Kuchen & Gebäck",
  "Brot",
  "Dessert",
  "Salat",
  "Getränk",
]);

function planBlock(app, menu, byId, change) {
  const plan = schedule(menu, byId);
  const warning = (...content) =>
    h("div", { class: "achtung" }, icon("warning"), h("div", {}, content));
  const names = (entries) =>
    entries.map(({ recipe }) => `„${recipe.title}“`).join(", ");
  const cook = (entry) =>
    button("Kochen", () => app.cook(entry.recipe, entry.dish.servings));
  const line = ({ kind, entry }) => {
    if (kind === "eat")
      return h(
        "b",
        { class: "essen" },
        `Essen: ${menu.title || "Guten Appetit"}`,
      );
    const { recipe, window, minutes } = entry;
    const label = {
      start: ["Anfangen", minutes],
      prep: ["Vorbereiten", recipe.prepMinutes],
      cook: ["Garen", recipe.cookMinutes],
      ready: ["Fertig", null],
    }[kind];
    return h(
      "div",
      {},
      h("b", {}, `${label[0]}: ${recipe.title}`),
      h(
        "small",
        {},
        [
          label[1] && formatMinutes(label[1]),
          (kind === "start" || kind === "prep") &&
            window &&
            "braucht den Cookit",
        ]
          .filter(Boolean)
          .join(" · "),
      ),
    );
  };
  const days = [...new Set(plan.events.map(({ at }) => dayOf(new Date(at))))];
  const waiting = plan.planned.filter(
    ({ ready, recipe, atOnce }) =>
      plan.eat - ready >= 30 * 60000 &&
      !atOnce &&
      !waitsCold.has(recipe.category),
  );
  const move = (entry, other) => {
    const changes = moveBefore(menu, entry, other);
    return (
      changes &&
      button(`„${entry.recipe.title}“ früher`, async () => {
        await change((current) => ({
          dishes: current.dishes.map((dish) =>
            dish.id === entry.dish.id ? { ...dish, ...changes } : dish,
          ),
        }));
        notice(
          `„${entry.recipe.title}“ ist jetzt ${readyText({ ...entry.dish, ...changes })}.`,
        );
      })
    );
  };
  return [
    h("h2", {}, "Zeitplan"),
    !plan.planned.length &&
      h(
        "p",
        { class: "hinweis" },
        "Sobald ein Gericht mit Zeitangabe dabei ist, steht hier, wann du womit anfängst.",
      ),
    plan.open.length > 0 &&
      warning(
        h(
          "p",
          {},
          "Noch nicht im Zeitplan: ",
          plan.open
            .map(({ dish, recipe }) => `„${recipe?.title ?? dish.title}“`)
            .join(", "),
          plan.open.every(({ recipe }) => recipe)
            ? ". Hier fehlt die Dauer. Trage sie oben beim Gericht ein."
            : ". Die Dauer fehlt, oder das Rezept ist nicht mehr in der Sammlung.",
        ),
      ),
    plan.late.length > 0 &&
      warning(
        h(
          "p",
          {},
          `Für ${names(plan.late)} ist der Anfang schon vorbei. Verschiebe das Essen, oder nimm ein schnelleres Gericht.`,
        ),
      ),
    plan.conflicts.map(({ a, b, from, to }) =>
      warning(
        h(
          "p",
          {},
          h("b", {}, "Der Cookit wird vielleicht doppelt gebraucht. "),
          `${names([a, b])} überschneiden sich zwischen ${clockTime(from)} und ${clockTime(to)} Uhr. Mach eins davon früher, dann bleiben ${rinseMinutes} Minuten zum Ausspülen.`,
        ),
        h("div", { class: "knopfreihe" }, move(a, b), move(b, a)),
      ),
    ),
    plan.planned.some(({ atOnce }) => atOnce) &&
      warning(
        h(
          "p",
          {},
          `${names(plan.planned.filter(({ atOnce }) => atOnce))}: Sous-vide Gegartes sollst du laut Bosch-Handbuch sofort essen. Plane es genau zum Essen ein.`,
        ),
      ),
    plan.planned
      .filter(({ short }) => short)
      .map(({ recipe, short, minutes }) =>
        warning(
          h(
            "p",
            {},
            `„${recipe.title}“: Die Schritte dauern zusammen mindestens ${formatMinutes(short)}, geplant sind ${formatMinutes(minutes)}. Prüfe die Dauer beim Gericht.`,
          ),
        ),
      ),
    plan.night.length > 0 &&
      warning(
        h(
          "p",
          {},
          `${names(plan.night)} würde mitten in der Nacht beginnen. Plane es lieber für den Vortag.`,
        ),
      ),
    days.map((day) => [
      h("h3", {}, formatDay(day)),
      h(
        "ol",
        { class: "zeitplan" },
        plan.events
          .filter(({ at }) => dayOf(new Date(at)) === day)
          .map((event) =>
            h(
              "li",
              { class: `ist-${event.kind}` },
              h("time", {}, clockTime(event.at)),
              line(event),
              (event.kind === "start" || event.kind === "prep") &&
                cook(event.entry),
            ),
          ),
      ),
    ]),
    waiting.length > 0 &&
      h(
        "p",
        { class: "hinweis" },
        `Bis zum Essen: Halte ${names(waiting)} bei mindestens 60 °C warm. Oder kühle schnell auf unter 7 °C ab und erhitze später 2 Minuten lang auf mindestens 70 °C, auch in der Mitte. (`,
        h(
          "a",
          {
            href: "https://www.bfr.bund.de/cm/350/verbrauchertipps-schutz-vor-lebensmittelbedingten-erkrankungen-durch-bakterielle-toxine.pdf",
            target: "_blank",
            rel: "noopener",
          },
          "Bundesinstitut für Risikobewertung",
        ),
        ")",
      ),
    plan.planned.length > 1 &&
      h(
        "p",
        { class: "hinweis" },
        "Der Plan rechnet mit den Zeiten aus deinen Rezepten. Wenn du mehr Portionen kochst, dauert manches länger.",
      ),
  ];
}

async function shoppingBlock(app, menu, byId, change) {
  const lines = menuLines(menu, byId);
  if (!lines.length)
    return [
      h("h2", {}, "Einkaufsliste"),
      h(
        "p",
        { class: "hinweis" },
        "Hier stehen alle Zutaten mit Mengen, sobald Gerichte dabei sind.",
      ),
    ];
  const pantry = availableNames((await app.store.list(stockList)).items);
  const inStock = new Map(
    lines.map(({ key, name }) => [key, inPantry(name, pantry)]),
  );
  const have = { ...menu.have };
  const owned = ({ key }) => have[key] ?? inStock.get(key);
  const send = button("", transfer, { kind: "haupt", symbol: "cart" });
  const from = `Menü ${menu.title || formatDay(menu.day)}`;
  function count() {
    const needed = lines.filter((line) => !owned(line)).length;
    send.lastChild.textContent = needed
      ? `${needed} ${needed === 1 ? "Zutat" : "Zutaten"} auf die Einkaufsliste`
      : "Du hast alles zu Hause";
    send.disabled = !needed;
  }
  async function transfer() {
    const texts = lines.filter((line) => !owned(line)).map(({ text }) => text);
    await app.store.changeList((items) => replaceItems(items, texts, from));
    app.scheduleSync();
    notice("Die Einkaufsliste ist auf dem neuesten Stand.", {
      label: "Liste öffnen",
      run: () => app.go("#/einkauf"),
    });
  }
  const rows = lines.map((line) => {
    const box = h("input", {
      type: "checkbox",
      checked: !owned(line),
      onchange: () => {
        have[line.key] = !box.checked;
        count();
        change(
          (current) => ({
            have: { ...current.have, [line.key]: !box.checked },
          }),
          { quiet: true },
        );
      },
    });
    return h(
      "label",
      { class: "haken" },
      box,
      h(
        "span",
        {},
        line.text,
        h(
          "small",
          {},
          line.from.join(", "),
          inStock.get(line.key) && " · steht in deinem Vorrat",
        ),
      ),
    );
  });
  count();
  return [
    h("h2", {}, "Einkaufsliste"),
    h(
      "p",
      {},
      "Alles, was du für das ganze Menü brauchst. Nimm den Haken weg bei dem, was du zu Hause hast.",
    ),
    h("div", { class: "auswahl zutatenwahl" }, rows),
    send,
    h(
      "p",
      { class: "hinweis" },
      "Änderst du das Menü, tippe noch einmal darauf. Offene Einträge aus diesem Menü werden ersetzt, Gekauftes bleibt abgehakt.",
    ),
  ];
}

export async function menuView(app, id) {
  const read = async () => (await app.store.list(listName)).items[id];
  const first = await read();
  if (!first || first.gone)
    return [
      app.backBar("#/planen", "Planen"),
      h(
        "section",
        { class: "leer" },
        h("h1", {}, "Dieses Menü gibt es nicht mehr"),
      ),
    ];
  const recipes = await app.recipes();
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const dishes = h("section", { class: "block" });
  const plan = h("section", { class: "block" });
  const shopping = h("section", { class: "block" });
  const storing = h("section", { class: "block" });
  const change = async (changes, { quiet = false } = {}) => {
    await changeMenus(app, (menus) =>
      changeItem(menus, id, changes(menus[id])),
    );
    if (!quiet) await show();
  };
  const set = (key, value) => change(() => ({ [key]: value }));

  async function show() {
    const menu = await read();
    const fill = (box, content) =>
      box.replaceChildren(...content.flat(3).filter(Boolean));
    fill(dishes, [
      h("h2", {}, "Gerichte"),
      !recipes.length &&
        h(
          "p",
          { class: "status" },
          "Deine Sammlung ist noch leer. Lege zuerst ein Rezept an.",
        ),
      menu.dishes.length > 0 &&
        h("ul", { class: "gerichte" }, menu.dishes.map(dishRow)),
      recipes.length > 0 &&
        button(
          "Gericht hinzufügen",
          async () => {
            const recipe = await pickRecipe(recipes, "Welches Gericht?");
            if (!recipe) return;
            const dish = newDish(recipe, await read());
            await change((current) => ({ dishes: [...current.dishes, dish] }));
            if (dish.days)
              notice(
                "Kuchen plane ich für den Vortag ein. Mit dem Stift änderst du das.",
              );
          },
          { symbol: "plus" },
        ),
    ]);
    fill(plan, planBlock(app, menu, byId, change));
    fill(shopping, await shoppingBlock(app, menu, byId, change));
    const cooked = menu.dishes.filter(({ recipeId }) => byId.has(recipeId));
    storing.hidden = !cooked.length;
    fill(storing, [
      h("h2", {}, "Nach dem Kochen"),
      h(
        "p",
        {},
        "Bleibt etwas übrig, oder hast du vorgekocht? Lagere die Portionen mit Datum ein.",
      ),
      h(
        "div",
        { class: "knopfreihe" },
        cooked.map((dish) => {
          const recipe = byId.get(dish.recipeId);
          return button(
            `${recipe.title} einlagern`,
            () =>
              storeDialog(
                app,
                recipe,
                menu.title === "Kochtag" && dish.servings
                  ? Math.round(dish.servings)
                  : 2,
              ),
            { symbol: "pot" },
          );
        }),
      ),
    ]);
  }
  function dishRow(dish) {
    const recipe = byId.get(dish.recipeId);
    const title = recipe?.title ?? dish.title;
    const minutes = recipe && durationOf(dish, recipe);
    return h(
      "li",
      {},
      h(
        "span",
        {},
        recipe
          ? h("a", { href: `#/rezept/${recipe.id}` }, title)
          : `${title} (nicht mehr in der Sammlung)`,
        recipe &&
          h(
            "small",
            {},
            [
              recipe.servings &&
                `${dish.servings ?? recipe.servings} ${recipe.servingsUnit}`,
              minutes ? `dauert ${formatMinutes(minutes)}` : "Dauer fehlt",
              readyText(dish),
            ]
              .filter(Boolean)
              .join(" · "),
          ),
      ),
      recipe &&
        iconButton(`${title}: Zeit und Menge ändern`, "edit", async () => {
          const changes = await dishDialog(dish, recipe);
          if (changes)
            await change((current) => ({
              dishes: current.dishes.map((item) =>
                item.id === dish.id ? { ...item, ...changes } : item,
              ),
            }));
        }),
      iconButton(`${title} aus dem Menü nehmen`, "close", async () => {
        const before = (await read()).dishes;
        await change((current) => ({
          dishes: current.dishes.filter((item) => item.id !== dish.id),
        }));
        notice(`„${title}“ aus dem Menü genommen.`, {
          label: "Rückgängig",
          run: () => set("dishes", before),
        });
      }),
    );
  }
  await show();
  return [
    app.backBar("#/planen", "Planen"),
    h(
      "div",
      { class: "editor" },
      h("h1", {}, "Menü"),
      h(
        "section",
        { class: "block" },
        h("h2", {}, "Das Essen"),
        field(
          "Name",
          h("input", {
            value: first.title,
            maxlength: "200",
            placeholder: "Zum Beispiel Sonntagsessen",
            onchange: (event) => set("title", event.target.value.trim()),
          }),
        ),
        h(
          "div",
          { class: "raster" },
          field(
            "Tag",
            h("input", {
              type: "date",
              value: first.day,
              onchange: (event) =>
                isDay(event.target.value) && set("day", event.target.value),
            }),
          ),
          field(
            "Essen um",
            h("input", {
              type: "time",
              value: first.time,
              onchange: (event) =>
                isTime(event.target.value) && set("time", event.target.value),
            }),
          ),
          field(
            "Personen",
            h("input", {
              type: "number",
              min: "1",
              max: "999",
              inputmode: "numeric",
              value: first.persons ?? "",
              onchange: (event) => {
                const persons = readServings(event.target);
                if (!persons) return;
                // Gerichte in Portionen rechnen mit, Stücke bleiben.
                change((current) => ({
                  persons,
                  dishes: current.dishes.map((dish) =>
                    /^(?:portion|person)/i.test(
                      byId.get(dish.recipeId)?.servingsUnit ?? "",
                    )
                      ? { ...dish, servings: persons }
                      : dish,
                  ),
                }));
              },
            }),
          ),
        ),
      ),
      dishes,
      plan,
      shopping,
      storing,
      h(
        "div",
        { class: "knopfreihe" },
        button(
          "Menü löschen",
          async () => {
            const yes = await confirmDialog(
              "Menü löschen?",
              "Die Rezepte und die Einkaufsliste bleiben erhalten.",
              "Löschen",
              { kind: "gefahr" },
            );
            if (!yes) return;
            await changeMenus(app, (menus) =>
              changeItem(menus, id, { gone: true }),
            );
            app.go("#/planen");
          },
          { kind: "gefahr", symbol: "trash" },
        ),
      ),
    ),
  ];
}

// Kommende und vergangene Menüs als Listen, null ohne Einträge.
export async function menuLists(app) {
  const menus = sortedMenus((await app.store.list(listName)).items);
  const today = dayOf();
  const list = (items) =>
    items.length > 0
      ? h(
          "ul",
          { class: "wissensliste" },
          items.map((menu) =>
            h(
              "li",
              {},
              h(
                "a",
                { href: `#/menue/${menu.id}` },
                h(
                  "span",
                  {},
                  h("b", {}, menu.title || "Menü"),
                  h(
                    "small",
                    {},
                    dayAndTime(menu),
                    menu.dishes.length > 0 &&
                      `: ${menu.dishes.map(({ title }) => title).join(", ")}`,
                  ),
                ),
                icon("next"),
              ),
            ),
          ),
        )
      : null;
  return {
    coming: list(menus.filter(({ day }) => day >= today)),
    past: list(menus.filter(({ day }) => day < today).reverse()),
  };
}
