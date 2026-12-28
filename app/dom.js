// Kleine Helfer für die Oberfläche. Texte landen immer als Textknoten im
// Dokument, nie als HTML.
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key === "class") node.className = value;
    else if (key === "value") node.value = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(
    ...children.flat(Infinity).filter((child) => child || child === 0),
  );
  // Bei Auswahlfeldern gibt es die Optionen erst jetzt.
  if (tag === "select" && props?.value !== undefined) node.value = props.value;
  return node;
}

const paths = {
  minus: "M5 12h14",
  plus: "M12 5v14M5 12h14",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  heart:
    "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20",
  gear: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  edit: "M4 20l1-4L16.5 4.5l3 3L8 19z",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13",
  up: "M12 19V5M6 11l6-6 6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  camera:
    "M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z",
  upload: "M12 16V4M7 9l5-5 5 5M5 20h14",
  copy: "M9 9h11v11H9zM15 9V4H4v11h5",
  share: "M12 15V4M8 8l4-4 4 4M6 12v8h12v-8",
  check: "M5 12.5l4.5 4.5L19 7.5",
  cloud:
    "M7 18.5a4.5 4.5 0 0 1-.4-9 5.5 5.5 0 0 1 10.6 1.5 3.8 3.8 0 0 1 .3 7.5z",
  sort: "M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4",
  clock: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4.5l2.5 2M9.5 2.5h5",
  cart: "M3 4h2.5l2 11h10l2-8H6.5M9 20h.01M16 20h.01",
  drop: "M12 3.5c3.5 4.2 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2-5.8 5.5-10zM9.5 14a2.6 2.6 0 0 0 2.5 2.5",
  calendar: "M4 6h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4",
  pot: "M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.5 12.5H5M19 12.5h2.5M9 6.5V4M12 6.5V3M15 6.5V4",
  thermometer: "M10 13.5V5.5a2 2 0 0 1 4 0v8a4 4 0 1 1-4 0zM12 10v7",
  star: "M12 4l2.5 5.2 5.7.8-4.1 4 1 5.7L12 17l-5.1 2.7 1-5.7-4.1-4 5.7-.8z",
  warning: "M12 4.5L21 19.5H3zM12 10v4.5M12 17h.01",
  book: "M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.1.9-1.1 1.7M12 16.5h.01",
  flask:
    "M10 3.5h4M10.5 3.5v6L5 18.5a1.4 1.4 0 0 0 1.2 2h11.6a1.4 1.4 0 0 0 1.2-2l-5.5-9v-6M8 14.5h8",
  plate:
    "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  compare: "M4 5h6.5v14H4zM13.5 5H20v14h-6.5z",
  close: "M6 6l12 12M18 6L6 18",
};
export function icon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "icon");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", paths[name]);
  svg.append(path);
  return svg;
}

export const button = (label, onclick, { kind = "", symbol, ...props } = {}) =>
  h(
    "button",
    { type: "button", class: `knopf ${kind}`, onclick, ...props },
    symbol && icon(symbol),
    h("span", {}, label),
  );
export const iconButton = (label, symbol, onclick, props = {}) =>
  h(
    "button",
    {
      type: "button",
      class: "symbolknopf",
      "aria-label": label,
      title: label,
      onclick,
      ...props,
    },
    icon(symbol),
  );

let noticeTimer;
export function notice(message, action) {
  const box = document.getElementById("meldung");
  clearTimeout(noticeTimer);
  const hide = () => box.replaceChildren();
  box.replaceChildren(
    h(
      "div",
      { class: "meldung" },
      h("span", {}, message),
      action &&
        h(
          "button",
          {
            type: "button",
            onclick: () => {
              hide();
              action.run();
            },
          },
          action.label,
        ),
    ),
  );
  noticeTimer = setTimeout(hide, action ? 9000 : 5000);
}

// Öffnet ein Fenster und liefert den Wert, mit dem close aufgerufen wurde.
// Zurück-Taste oder Escape liefern null.
export function dialog(title, build) {
  return new Promise((resolve) => {
    let result = null;
    const close = (value = null) => {
      result = value;
      box.close();
    };
    const box = h(
      "dialog",
      { "aria-label": title },
      h("h2", {}, title),
      build(close),
    );
    box.addEventListener("close", () => {
      box.remove();
      resolve(result);
    });
    document.body.append(box);
    box.showModal();
  });
}
export const confirmDialog = (title, message, yes, { kind = "haupt" } = {}) =>
  dialog(title, (close) => [
    h("p", {}, message),
    h(
      "div",
      { class: "knopfreihe" },
      button("Abbrechen", () => close(false)),
      button(yes, () => close(true), { kind }),
    ),
  ]);

// Auswahl aus wenigen Möglichkeiten, eine ist immer gewählt.
export function chipRow(label, names, chosen, onpick, style = "chips") {
  const box = h("div", { class: style, role: "group", "aria-label": label });
  const mark = (name) => {
    for (const item of box.children)
      item.setAttribute("aria-pressed", String(item.dataset.wert === name));
  };
  box.append(
    ...names.map((name) =>
      h(
        "button",
        {
          type: "button",
          "data-wert": name,
          onclick: () => {
            mark(name);
            onpick(name);
          },
        },
        name,
      ),
    ),
  );
  mark(chosen);
  return box;
}

export function field(label, control, hint) {
  return h(
    "label",
    { class: "feld" },
    h("span", { class: "feldname" }, label),
    control,
    hint && h("span", { class: "hinweis" }, hint),
  );
}
