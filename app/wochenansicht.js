import { button, dialog, field, h, iconButton, notice } from "./dom.js";
import { availableNames, stockList } from "./bestand.js";
import { addItems, changeItem, visibleItems } from "./einkauf.js";
import { sortedMenus } from "./menue.js";
import { matches, newId } from "./modell.js";
import { inPantry } from "./vorrat.js";
import {
  addDays,
  combineIngredients,
  dayOf,
  formatDay,
  mealsOn,
  weekOf,
} from "./wochenplan.js";

const listName = "wochenplan";
const short = { day: "numeric", month: "numeric" };
const weekName = (days) =>
  `${formatDay(days[0], short)} bis ${formatDay(days[6], short)}`;
let shownWeek = null;

const changePlan = async (app, change) => {
  await app.store.changeList(change, listName);
  app.scheduleSync();
};
export const addMeal = (app, recipe, day, servings, stock) =>
  changePlan(app, (plan) => ({
    ...plan,
    [newId()]: {
      day,
      recipeId: recipe.id,
      title: recipe.title,
      servings,
      ...(stock && { stock }),
      at: Date.now(),
      gone: false,
    },
  }));

export function daySelect(selected, start = weekOf(dayOf())[0], end = null) {
  const days = Array.from({ length: 28 }, (_, index) =>
    addDays(start, index),
  ).filter((day) => !end || day <= end);
  if (!days.includes(selected)) days.unshift(selected);
  return h(
    "select",
    { value: selected },
    days.map((day) =>
      h(
        "option",
        { value: day },
        (day === dayOf() ? "Heute, " : "") + formatDay(day),
      ),
    ),
  );
}
export const servingsInput = (value) =>
  h("input", {
    type: "number",
    min: "1",
    max: "999",
    inputmode: "numeric",
    value: value ?? "",
  });
export const readServings = (input) => {
  const value = Number(input.value);
  return value >= 1 && value <= 999 ? value : null;
};

export async function planDialog(app, recipe, servings) {
  const day = daySelect(dayOf());
  const count = servingsInput(servings);
  const yes = await dialog("In den Wochenplan", (close) => [
    h("p", {}, recipe.title),
    field("Tag", day),
    recipe.servings && field(recipe.servingsUnit, count),
    h(
      "div",
      { class: "knopfreihe" },
      button("Abbrechen", () => close(false)),
      button("Eintragen", () => close(true), { kind: "haupt" }),
    ),
  ]);
  if (!yes) return false;
  await addMeal(app, recipe, day.value, recipe.servings && readServings(count));
  shownWeek = weekOf(day.value)[0];
  notice(`Eingeplant für ${formatDay(day.value)}.`, {
    label: "Plan öffnen",
    run: () => app.go("#/planen"),
  });
  return true;
}

export async function pickRecipe(recipes, title) {
  return dialog(title, (close) => {
    const list = h("div", { class: "rezeptwahl" });
    const show = (query) => {
      const found = recipes.filter((recipe) => matches(recipe, query));
      list.replaceChildren(
        ...(found.length
          ? found
              .slice(0, 60)
              .map((recipe) =>
                h(
                  "button",
                  { type: "button", onclick: () => close(recipe) },
                  recipe.title,
                ),
              )
          : [h("p", { class: "hinweis" }, "Nichts gefunden.")]),
      );
    };
    show("");
    return [
      h("input", {
        type: "search",
        placeholder: "Name oder Zutat suchen",
        "aria-label": "Rezept suchen",
        oninput: (event) => show(event.target.value),
      }),
      list,
      h(
        "div",
        { class: "knopfreihe" },
        button("Abbrechen", () => close()),
      ),
    ];
  });
}

async function mealDialog(app, meal, recipe) {
  const day = daySelect(meal.day);
  const count = servingsInput(meal.servings ?? recipe?.servings);
  const result = await dialog(recipe?.title ?? meal.title, (close) => [
    field("Tag", day),
    recipe?.servings && field(recipe.servingsUnit, count),
    h(
      "div",
      { class: "knopfreihe" },
      button("Abbrechen", () => close()),
      button("Speichern", () => close(true), { kind: "haupt" }),
    ),
  ]);
  if (!result) return false;
  await changePlan(app, (plan) =>
    changeItem(plan, meal.id, {
      day: day.value,
      servings: recipe?.servings ? readServings(count) : meal.servings,
    }),
  );
  return true;
}

// Gemeinsame Einkaufsliste. Vergangene Tage der Woche zählen nicht mehr.
async function shoppingDialog(app, days, plan, byId) {
  const meals = days
    .filter((day) => day >= dayOf())
    .flatMap((day) => mealsOn(plan, day))
    .filter((meal) => byId.has(meal.recipeId) && !meal.stock)
    .map((meal) => {
      const recipe = byId.get(meal.recipeId);
      return {
        recipe,
        factor:
          recipe.servings && meal.servings
            ? meal.servings / recipe.servings
            : 1,
      };
    });
  const lines = combineIngredients(meals);
  if (!lines.length)
    return notice("Für heute und die nächsten Tage ist nichts eingeplant.");
  const from = `Wochenplan ${weekName(days)}`;
  const earlier = visibleItems((await app.store.list()).items).filter(
    (item) => item.from === from,
  );
  const bought = new Set(
    earlier.filter((item) => item.done).map((item) => item.text),
  );
  const open = earlier.filter((item) => !item.done);
  const pantry = availableNames((await app.store.list(stockList)).items);
  const texts = await dialog("Einkaufsliste für die Woche", (close) => {
    const rows = lines.map((line) => {
      const box = h("input", {
        type: "checkbox",
        checked: !bought.has(line.text) && !inPantry(line.name, pantry),
      });
      return {
        text: line.text,
        box,
        row: h(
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
              inPantry(line.name, pantry) && " · steht in deinem Vorrat",
            ),
          ),
        ),
      };
    });
    return [
      h(
        "p",
        {},
        "Nimm den Haken weg bei allem, was du schon hast.",
        open.length > 0 &&
          " Die offenen Einträge aus diesem Wochenplan werden dabei ersetzt.",
      ),
      h(
        "div",
        { class: "auswahl" },
        rows.map(({ row }) => row),
      ),
      h(
        "div",
        { class: "knopfreihe" },
        button("Abbrechen", () => close()),
        button(
          "Übernehmen",
          () =>
            close(
              rows.filter(({ box }) => box.checked).map(({ text }) => text),
            ),
          { kind: "haupt" },
        ),
      ),
    ];
  });
  if (!texts) return;
  await app.store.changeList((items) =>
    addItems(
      open.reduce((all, { id }) => changeItem(all, id, { gone: true }), items),
      texts,
      from,
    ),
  );
  app.scheduleSync();
  notice(
    `${texts.length} ${texts.length === 1 ? "Eintrag" : "Einträge"} auf der Einkaufsliste.`,
    { label: "Liste öffnen", run: () => app.go("#/einkauf") },
  );
}

// Der Wochenplan als Teil der Seite „Planen“.
export async function weekPart(app) {
  const recipes = await app.recipes();
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const today = dayOf();
  shownWeek ??= weekOf(today)[0];
  const days = weekOf(shownWeek);
  const plan = (await app.store.list(listName)).items;
  const again = () => app.render({ keepScroll: true });
  const jump = async (weeks) => {
    shownWeek = weeks ? addDays(shownWeek, weeks * 7) : weekOf(today)[0];
    await again();
    document
      .querySelector(`[data-woche="${weeks}"]`)
      ?.focus({ preventScroll: true });
  };
  const stock = (await app.store.list(stockList)).items;
  const menus = sortedMenus((await app.store.list("menues")).items);
  const planned = days.some((day) => mealsOn(plan, day).length);
  const mealRow = (meal) => {
    const recipe = byId.get(meal.recipeId);
    const title = recipe?.title ?? meal.title;
    return h(
      "li",
      {},
      h(
        "span",
        {},
        recipe
          ? h("a", { href: `#/rezept/${recipe.id}` }, title)
          : meal.stock
            ? title
            : `${title} (nicht mehr in der Sammlung)`,
        meal.stock &&
          h(
            "small",
            {},
            `${meal.servings} ${meal.servings === 1 ? "Portion" : "Portionen"}, vorgekocht`,
            stock[meal.stock]?.place === "gefrier" &&
              ". Am Abend vorher zum Auftauen in den Kühlschrank legen.",
          ),
        !meal.stock &&
          recipe?.servings &&
          h(
            "small",
            {},
            `${meal.servings ?? recipe.servings} ${recipe.servingsUnit}`,
          ),
      ),
      // Vorgekochtes hat ein Datum: herausnehmen und neu einplanen.
      meal.stock
        ? h("span")
        : iconButton(`${title}: Tag oder Menge ändern`, "edit", async () => {
            if (await mealDialog(app, meal, recipe)) again();
          }),
      iconButton(`${title} aus dem Plan nehmen`, "close", async () => {
        const set = (gone) =>
          changePlan(app, (items) => changeItem(items, meal.id, { gone }));
        await set(true);
        await again();
        notice(`„${title}“ aus dem Plan genommen.`, {
          label: "Rückgängig",
          run: async () => {
            await set(false);
            again();
          },
        });
      }),
    );
  };
  return [
    h(
      "div",
      { class: "woche" },
      h(
        "div",
        { class: "wochenwahl" },
        iconButton("Vorige Woche", "back", () => jump(-1), {
          "data-woche": "-1",
        }),
        h("p", { "aria-live": "polite" }, weekName(days)),
        iconButton("Nächste Woche", "next", () => jump(1), {
          "data-woche": "1",
        }),
        !days.includes(today) &&
          button("Diese Woche", () => jump(0), { kind: "leise" }),
      ),
      !recipes.length &&
        h(
          "p",
          { class: "status" },
          "Deine Sammlung ist noch leer. Lege zuerst ein Rezept an.",
        ),
      h(
        "ol",
        { class: "wochentage" },
        days.map((day) => {
          const meals = mealsOn(plan, day);
          return h(
            "li",
            {
              class: day === today ? "heute" : day < today ? "vorbei" : "",
            },
            h(
              "div",
              { class: "tageskopf" },
              h(
                "h3",
                {},
                formatDay(day),
                day === today && h("span", {}, "Heute"),
              ),
              recipes.length > 0 &&
                iconButton(`Rezept für ${formatDay(day)}`, "plus", async () => {
                  const recipe = await pickRecipe(recipes, formatDay(day));
                  if (!recipe) return;
                  await addMeal(app, recipe, day, recipe.servings);
                  again();
                }),
            ),
            meals.length > 0 && h("ul", {}, meals.map(mealRow)),
            menus
              .filter((menu) => menu.day === day)
              .map((menu) =>
                h(
                  "p",
                  {},
                  h(
                    "a",
                    { href: `#/menue/${menu.id}` },
                    `${menu.title || "Menü"}, Essen um ${menu.time} Uhr`,
                  ),
                ),
              ),
          );
        }),
      ),
      planned &&
        button(
          "Einkaufsliste für die Woche",
          () => shoppingDialog(app, days, plan, byId),
          { kind: "haupt", symbol: "cart" },
        ),
    ),
  ];
}
