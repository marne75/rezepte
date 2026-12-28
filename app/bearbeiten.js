// Rezept anlegen und bearbeiten. Die Reihenfolge der Schritte lässt sich nur
// im eigenen Modus „Reihenfolge ändern“ und nur mit Pfeilknöpfen ändern, damit
// beim Scrollen oder Tippen nichts verrutscht.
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
import { asCopy } from "./abgleich.js";
import { suggest, suggestionText } from "./vorschlaege.js";
import {
  categories,
  deviceIssues,
  emptyDevice,
  emptyIngredient,
  emptyRecipe,
  emptyStep,
  newId,
  parseIngredients,
  parseSteps,
  readRecipe,
  temperatureRange,
  tidyRecipe,
  tools,
} from "./modell.js";

const numberOrNull = (value) => {
  const number = Number(String(value).replace(",", "."));
  return String(value).trim() === "" || !Number.isFinite(number)
    ? null
    : number;
};

async function shrinkPhoto(file) {
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  // Das neue Bild enthält keine Aufnahmedaten wie den Ort mehr.
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("Kein Bild"))),
      "image/jpeg",
      0.84,
    ),
  );
}

export async function editor(app, id) {
  const { store } = app;
  const entry = id ? await store.get(id) : null;
  if (id && (!entry || entry.purged || entry.recipe.deletedAt !== null))
    return null;
  const draftKey = `entwurf:${id ?? "neu"}`;
  const draft = await store.value(draftKey);
  const original = entry?.recipe ?? emptyRecipe();
  if (!entry) original.ingredients = [emptyIngredient()];
  if (!entry) original.steps = [emptyStep()];
  const recipe = draft ? readRecipe(draft.recipe) : structuredClone(original);
  const startRev = draft ? draft.rev : (entry?.rev ?? null);
  let touched = Boolean(draft);
  // Nur nach dem Einlesen: sagt, was zu prüfen ist.
  const hint = draft?.hint;
  let finished = false;

  let draftTimer;
  const changed = () => {
    touched = true;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 300);
  };
  const saveDraft = () => {
    if (!finished)
      return store.setValue(draftKey, {
        recipe: structuredClone(recipe),
        rev: startRev,
        hint,
      });
  };
  const dropDraft = async () => {
    finished = true;
    clearTimeout(draftTimer);
    await store.removeValue(draftKey);
  };

  const bind = (target, key, props = {}, tag = "input") =>
    h(tag, {
      ...props,
      value: target[key] ?? "",
      oninput: (event) => {
        target[key] = event.target.value;
        changed();
      },
    });
  const bindNumber = (target, key, props = {}, after) =>
    h("input", {
      type: "number",
      inputmode: "numeric",
      min: "0",
      ...props,
      value: target[key] ?? "",
      oninput: (event) => {
        target[key] = numberOrNull(event.target.value);
        changed();
        after?.();
      },
    });
  const area = (target, key, props) => {
    const node = bind(target, key, props, "textarea");
    // Wächst mit dem Text, damit beim Bearbeiten alles sichtbar bleibt.
    const fit = () => {
      node.style.height = "auto";
      node.style.height = `${node.scrollHeight + 2}px`;
    };
    node.addEventListener("input", fit);
    requestAnimationFrame(fit);
    return node;
  };

  // ----- Foto -----
  const photoBox = h("div", { class: "fotowahl" });
  const pickPhoto = h("input", {
    type: "file",
    accept: "image/*",
    class: "unsichtbar",
    "aria-label": "Foto auswählen",
    onchange: async () => {
      const file = pickPhoto.files[0];
      pickPhoto.value = "";
      if (!file) return;
      try {
        const blob = await shrinkPhoto(file);
        const photoId = newId();
        await store.savePhoto(photoId, blob);
        recipe.photoId = photoId;
        changed();
        showPhoto();
      } catch {
        notice("Dieses Bild lässt sich nicht öffnen. Nimm ein JPG oder PNG.");
      }
    },
  });
  async function showPhoto() {
    const url = await app.photoUrl(recipe.photoId);
    photoBox.classList.toggle("hat-foto", Boolean(url));
    photoBox.replaceChildren(
      ...[
        pickPhoto,
        url
          ? h("img", { src: url, alt: "Foto des Rezepts" })
          : h(
              "button",
              {
                type: "button",
                class: "fotoflaeche",
                onclick: () => pickPhoto.click(),
              },
              icon("camera"),
              "Foto hinzufügen",
            ),
        url &&
          h(
            "div",
            { class: "knopfreihe" },
            button("Anderes Foto", () => pickPhoto.click(), {
              symbol: "camera",
            }),
            button("Entfernen", () => {
              recipe.photoId = null;
              changed();
              showPhoto();
            }),
          ),
      ].filter(Boolean),
    );
  }
  await showPhoto();

  // ----- Zutaten -----
  const ingredientList = h("div", { class: "zutatenliste" });
  const focusLast = (list, selector) =>
    [...list.querySelectorAll(selector)].at(-1)?.focus();
  function removeWithUndo(key, item, label, show) {
    const index = recipe[key].indexOf(item);
    recipe[key].splice(index, 1);
    changed();
    show();
    notice(`${label} entfernt.`, {
      label: "Rückgängig",
      run: () => {
        recipe[key].splice(index, 0, item);
        if (!finished) changed();
        show();
      },
    });
  }
  function addIngredient(after) {
    const index = after
      ? recipe.ingredients.indexOf(after) + 1
      : recipe.ingredients.length;
    recipe.ingredients.splice(
      index,
      0,
      emptyIngredient(recipe.ingredients[index - 1]?.group ?? ""),
    );
    changed();
    showIngredients();
    ingredientList.querySelectorAll(".menge-eingabe")[index]?.focus();
  }
  function showIngredients() {
    const rows = [];
    let group = "";
    for (const item of recipe.ingredients) {
      if (item.group !== group) {
        group = item.group;
        const members = [];
        for (
          let i = recipe.ingredients.indexOf(item);
          recipe.ingredients[i]?.group === item.group;
          i++
        )
          members.push(recipe.ingredients[i]);
        if (group)
          rows.push(
            h("input", {
              class: "gruppenname",
              value: group.trim(),
              "aria-label": "Überschrift der Zutatengruppe",
              onchange: (event) => {
                for (const member of members)
                  member.group = event.target.value.trim();
                changed();
                showIngredients();
              },
            }),
          );
      }
      rows.push(
        h(
          "div",
          { class: "zutat" },
          bind(item, "amount", {
            class: "menge-eingabe",
            placeholder: "200 g",
            "aria-label": "Menge",
            maxlength: "60",
            enterkeyhint: "next",
            onkeydown: (event) => {
              if (event.key !== "Enter" || event.isComposing) return;
              event.preventDefault();
              event.target.nextElementSibling.focus();
            },
          }),
          h("input", {
            value: item.name,
            placeholder: "Zutat",
            "aria-label": "Zutat",
            maxlength: "300",
            enterkeyhint: "next",
            oninput: (event) => {
              item.name = event.target.value;
              changed();
            },
            onkeydown: (event) => {
              if (event.key !== "Enter" || event.isComposing) return;
              event.preventDefault();
              addIngredient(item);
            },
          }),
          iconButton(`${item.name || "Zutat"} entfernen`, "close", () =>
            removeWithUndo(
              "ingredients",
              item,
              item.name || "Zutat",
              showIngredients,
            ),
          ),
        ),
      );
    }
    ingredientList.replaceChildren(...rows);
  }
  showIngredients();

  const pasteDialog = (title, hint, placeholder) =>
    dialog(title, (close) => {
      const input = h("textarea", { rows: "10", placeholder });
      return [
        h("p", {}, hint),
        field("Text", input),
        h(
          "div",
          { class: "knopfreihe" },
          button("Abbrechen", () => close()),
          button("Übernehmen", () => close(input.value), { kind: "haupt" }),
        ),
      ];
    });
  const isBlankIngredient = (item) => !item.name.trim() && !item.amount.trim();
  const isBlankStep = (step) =>
    !step.title.trim() && !step.text.trim() && !step.device;

  // ----- Schritte -----
  const stepList = h("ol", { class: "schrittliste" });
  const orderButton = button(
    "Reihenfolge ändern",
    () => {
      ordering = !ordering;
      showSteps();
    },
    { symbol: "sort" },
  );
  let ordering = false;

  function devicePanel(step) {
    const box = h("div", { class: "geraet-eingabe" });
    const offers = h("div", { class: "vorschlaege" });
    let shown = "";
    const showOffers = () => {
      if (step.device) return;
      const found = suggest(step);
      const mark = found.map((item) => item.subject).join();
      if (mark === shown && offers.childElementCount === found.length) return;
      shown = mark;
      offers.replaceChildren(
        ...found.map((item) =>
          h(
            "div",
            { class: "vorschlag" },
            h("p", {}, h("b", {}, item.subject), h("br"), suggestionText(item)),
            h(
              "p",
              { class: "hinweis" },
              `Gilt für ${item.scope}. ${item.hint} (Bosch-Handbuch, S. ${item.page})`,
            ),
            button("Vorschlag übernehmen", () => {
              step.device = { ...item.device };
              changed();
              show();
              notice(
                item.ranges.seconds?.length > 1
                  ? "Übernommen, mit der kürzesten Zeit. Verlängere bei Bedarf."
                  : "Vorschlag übernommen.",
              );
            }),
          ),
        ),
      );
    };
    box.addEventListener("textgeaendert", showOffers);
    const show = () => {
      if (!step.device) {
        box.replaceChildren(
          button(
            "Cookit-Einstellung hinzufügen",
            () => {
              step.device = emptyDevice();
              changed();
              show();
              box.querySelector("select").focus();
            },
            { symbol: "plus", kind: "leise" },
          ),
          offers,
        );
        showOffers();
        return;
      }
      const { device } = step;
      const issues = h("div", { class: "fehler", role: "status" });
      const check = () =>
        issues.replaceChildren(
          ...deviceIssues(device).map((issue) => h("p", {}, issue)),
        );
      const tool = tools.find((item) => item.name === device.tool);
      const speeds = [];
      if (tool.max !== null)
        for (let speed = tool.min; speed <= tool.max; speed++)
          speeds.push(speed);
      if (device.speed !== null && !speeds.includes(device.speed))
        speeds.push(device.speed);
      const time = {
        minutes:
          device.seconds === null ? null : Math.floor(device.seconds / 60),
        seconds: device.seconds === null ? null : device.seconds % 60 || null,
      };
      const setTime = () => {
        const total = (time.minutes ?? 0) * 60 + (time.seconds ?? 0);
        device.seconds = total || null;
        check();
      };
      box.replaceChildren(
        h(
          "fieldset",
          {},
          h("legend", {}, "Cookit-Einstellung"),
          field(
            "Werkzeug",
            h(
              "select",
              {
                value: device.tool,
                onchange: (event) => {
                  device.tool = event.target.value;
                  const next = tools.find((item) => item.name === device.tool);
                  // Eine Stufe, die es beim neuen Werkzeug nicht gibt, muss
                  // neu gewählt werden.
                  if (
                    next.max === null ||
                    device.speed < next.min ||
                    device.speed > next.max
                  )
                    device.speed = null;
                  changed();
                  show();
                  box.querySelector("select").focus();
                },
              },
              tools.map((item) => h("option", { value: item.name }, item.name)),
            ),
          ),
          tool.max !== null &&
            field(
              "Stufe",
              h(
                "select",
                {
                  value: device.speed ?? "",
                  onchange: (event) => {
                    device.speed = numberOrNull(event.target.value);
                    changed();
                    check();
                  },
                },
                h("option", { value: "" }, "wählen"),
                speeds.map((speed) =>
                  h("option", { value: speed }, String(speed)),
                ),
              ),
            ),
          field(
            "Temperatur (°C)",
            bindNumber(
              device,
              "temperatureC",
              {
                placeholder: "aus",
                min: temperatureRange.min,
                max: temperatureRange.max,
              },
              check,
            ),
          ),
          field(
            "Minuten",
            bindNumber(time, "minutes", { placeholder: "0" }, setTime),
          ),
          field(
            "Sekunden",
            bindNumber(
              time,
              "seconds",
              { placeholder: "0", max: "59" },
              setTime,
            ),
          ),
        ),
        issues,
        button(
          "Einstellung entfernen",
          () => {
            const old = step.device;
            step.device = null;
            changed();
            show();
            notice("Cookit-Einstellung entfernt.", {
              label: "Rückgängig",
              run: () => {
                step.device = old;
                if (!finished) changed();
                show();
              },
            });
          },
          { kind: "leise" },
        ),
      );
      check();
    };
    show();
    return box;
  }

  function moveStep(step, by) {
    const from = recipe.steps.indexOf(step);
    recipe.steps.splice(from, 1);
    recipe.steps.splice(from + by, 0, step);
    changed();
    showSteps();
    const row = stepList.children[from + by];
    const buttons = [...row.querySelectorAll("button")];
    (buttons[by < 0 ? 0 : 1].disabled
      ? buttons[by < 0 ? 1 : 0]
      : buttons[by < 0 ? 0 : 1]
    ).focus();
    notice(`Schritt ist jetzt an Stelle ${from + by + 1}.`);
  }

  function showSteps() {
    orderButton.hidden = recipe.steps.length < 2;
    if (recipe.steps.length < 2) ordering = false;
    orderButton.lastChild.textContent = ordering
      ? "Reihenfolge fertig"
      : "Reihenfolge ändern";
    orderButton.classList.toggle("haupt", ordering);
    addStepRow.hidden = ordering;
    stepList.classList.toggle("ordnen", ordering);
    stepList.replaceChildren(
      ...recipe.steps.map((step, index) => {
        const last = recipe.steps.length - 1;
        if (ordering)
          return h(
            "li",
            {},
            h(
              "span",
              { class: "kurztext" },
              step.title || step.text || "Leerer Schritt",
            ),
            iconButton("Nach oben", "up", () => moveStep(step, -1), {
              disabled: index === 0,
            }),
            iconButton("Nach unten", "down", () => moveStep(step, 1), {
              disabled: index === last,
            }),
          );
        const panel = devicePanel(step);
        return h(
          "li",
          { oninput: () => panel.dispatchEvent(new Event("textgeaendert")) },
          h(
            "div",
            { class: "schrittkopf" },
            bind(step, "title", {
              placeholder: "Überschrift",
              "aria-label": `Überschrift von Schritt ${index + 1}`,
              maxlength: "200",
              class: "schritttitel",
            }),
            iconButton(`Schritt ${index + 1} entfernen`, "close", () =>
              removeWithUndo("steps", step, `Schritt ${index + 1}`, showSteps),
            ),
          ),
          area(step, "text", {
            rows: "2",
            placeholder: "Was ist zu tun?",
            "aria-label": `Beschreibung von Schritt ${index + 1}`,
            maxlength: "5000",
          }),
          panel,
          h(
            "details",
            { class: "eigenes-warum", open: Boolean(step.why || step.sign) },
            h("summary", {}, "Warum, und woran erkenne ich es?"),
            h(
              "p",
              { class: "hinweis" },
              "Bleibt beides leer, zeigt die App ihre eigene Erklärung, wenn sie eine kennt. Bosch bekommt diese Texte nicht.",
            ),
            field(
              "Warum mache ich das?",
              area(step, "why", {
                rows: "2",
                maxlength: "1000",
                placeholder:
                  "Zum Beispiel: Agar muss kochen, sonst löst es sich nicht.",
              }),
            ),
            field(
              "Woran erkenne ich, dass es fertig ist?",
              area(step, "sign", {
                rows: "2",
                maxlength: "1000",
                placeholder:
                  "Zum Beispiel: Ein Tropfen auf dem kalten Teller wird fest.",
              }),
            ),
          ),
        );
      }),
    );
  }
  const addStepRow = h(
    "div",
    { class: "knopfreihe" },
    button(
      "Schritt hinzufügen",
      () => {
        recipe.steps.push(emptyStep());
        changed();
        showSteps();
        focusLast(stepList, ".schritttitel");
      },
      { symbol: "plus" },
    ),
    button("Text einfügen", async () => {
      const value = await pasteDialog(
        "Zubereitung einfügen",
        "Nummerierte Absätze oder Leerzeilen trennen die Schritte.",
        "1. Zwiebeln schneiden.\n2. In Butter anbraten.",
      );
      if (!value?.trim()) return;
      recipe.steps = [
        ...recipe.steps.filter((step) => !isBlankStep(step)),
        ...parseSteps(value),
      ];
      changed();
      showSteps();
    }),
  );
  showSteps();

  // ----- Speichern -----
  const titleInput = bind(recipe, "title", {
    maxlength: "200",
    placeholder: "Zum Beispiel Kürbissuppe",
    class: "namensfeld",
  });
  const titleError = h("p", { class: "fehler", role: "alert" });
  async function save() {
    const tidy = tidyRecipe(recipe);
    if (!tidy.title) {
      titleError.textContent = "Gib dem Rezept einen Namen.";
      titleInput.focus();
      return;
    }
    const current = entry && (await store.get(recipe.id));
    await dropDraft();
    if (current && current.rev !== startRev) {
      // Während des Bearbeitens kam eine andere Fassung an. Zählt nur, wenn
      // sich mehr als Favorit, Tagebuch oder Hochlade-Stand geändert hat.
      const core = (value) => {
        // readRecipe ergänzt Felder, die es in älteren Fassungen nicht gab.
        const { favorite, published, diary, updatedAt, ...rest } =
          readRecipe(value);
        return JSON.stringify(rest);
      };
      if (core(current.recipe) !== core(original) || draft) {
        if (
          core(current.recipe) !== core(tidy) &&
          current.recipe.deletedAt === null
        ) {
          await store.save(asCopy(current.recipe, "andere Fassung"));
          notice(
            "Das Rezept wurde inzwischen auch woanders geändert. Beide Fassungen sind da.",
          );
        }
      }
      tidy.favorite = current.recipe.favorite;
      tidy.published = current.recipe.published;
      tidy.diary = current.recipe.diary ?? [];
    }
    await store.save(tidy);
    navigator.storage?.persist?.();
    app.scheduleSync();
    // Zurück-Taste soll nicht wieder in die Bearbeitung führen.
    location.replace(`#/rezept/${recipe.id}`);
  }
  async function cancel() {
    if (
      touched &&
      !(await confirmDialog(
        "Änderungen verwerfen?",
        "Was du seit dem letzten Speichern geändert hast, geht verloren.",
        "Verwerfen",
        { kind: "gefahr" },
      ))
    )
      return;
    await dropDraft();
    location.replace(id ? `#/rezept/${id}` : "#/");
  }

  const section = (title, ...children) =>
    h("section", { class: "block" }, h("h2", {}, title), ...children);

  return [
    h(
      "header",
      { class: "leiste editorleiste" },
      h("h1", {}, id ? "Rezept bearbeiten" : "Neues Rezept"),
      h(
        "div",
        { class: "kopf-rechts" },
        button("Abbrechen", cancel),
        button("Speichern", save, { kind: "haupt", symbol: "check" }),
      ),
    ),
    draft &&
      h(
        "p",
        { class: "status" },
        hint ??
          "Deine Eingaben vom letzten Mal sind noch da. Speichere sie oder brich ab, um sie zu verwerfen.",
      ),
    h(
      "div",
      { class: "editor" },
      section(
        "Das Rezept",
        photoBox,
        field("Name", titleInput),
        titleError,
        field(
          "Kurz beschrieben",
          area(recipe, "description", {
            rows: "2",
            maxlength: "2000",
            placeholder: "Ein bis zwei Sätze",
          }),
        ),
        h(
          "div",
          { class: "raster" },
          field(
            "Kategorie",
            h(
              "select",
              {
                value: recipe.category,
                onchange: (event) => {
                  recipe.category = event.target.value;
                  changed();
                },
              },
              categories.map((name) => h("option", { value: name }, name)),
            ),
          ),
          field("Menge", bindNumber(recipe, "servings", { min: "1" })),
          field(
            "Einheit",
            bind(recipe, "servingsUnit", {
              maxlength: "40",
              placeholder: "Portionen",
            }),
          ),
          field(
            "Vorbereitung (Min.)",
            bindNumber(recipe, "prepMinutes", { placeholder: "–" }),
          ),
          field(
            "Garzeit (Min.)",
            bindNumber(recipe, "cookMinutes", { placeholder: "–" }),
          ),
        ),
      ),
      section(
        "Zutaten",
        ingredientList,
        h(
          "div",
          { class: "knopfreihe" },
          button("Zutat hinzufügen", () => addIngredient(), {
            symbol: "plus",
          }),
          button("Überschrift", () => {
            const names = new Set(recipe.ingredients.map((item) => item.group));
            let name = "Neue Gruppe";
            for (let i = 2; names.has(name); i++) name = `Neue Gruppe ${i}`;
            recipe.ingredients.push(emptyIngredient(name));
            changed();
            showIngredients();
            const input = [
              ...ingredientList.querySelectorAll(".gruppenname"),
            ].at(-1);
            input.focus();
            input.select();
          }),
          button("Liste einfügen", async () => {
            const value = await pasteDialog(
              "Zutatenliste einfügen",
              "Eine Zutat pro Zeile. Eine Zeile mit Doppelpunkt am Ende wird zur Überschrift.",
              "Teig:\n200 g Mehl\n2 Eier\nBelag:\n500 g Äpfel",
            );
            if (!value?.trim()) return;
            recipe.ingredients = [
              ...recipe.ingredients.filter((item) => !isBlankIngredient(item)),
              ...parseIngredients(value),
            ];
            changed();
            showIngredients();
          }),
        ),
      ),
      h(
        "section",
        { class: "block" },
        h(
          "div",
          { class: "blockkopf" },
          h("h2", {}, "Zubereitung"),
          orderButton,
        ),
        stepList,
        addStepRow,
      ),
      section(
        "Nur für dich",
        h(
          "p",
          { class: "hinweis" },
          "Notizen und Quelle werden nie mit hochgeladen.",
        ),
        field(
          "Notizen",
          area(recipe, "notes", {
            rows: "3",
            maxlength: "10000",
            placeholder:
              "Was hat gut geklappt, was machst du nächstes Mal anders?",
          }),
        ),
        field(
          "Quelle",
          bind(recipe, "source", {
            maxlength: "1000",
            placeholder: "Link, Buch oder Person",
          }),
        ),
      ),
    ),
  ];
}
