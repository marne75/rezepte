// Küchentimer. Gespeichert wird der Endzeitpunkt, damit ein Timer auch einen
// Neustart der App übersteht. Klingeln kann er nur, solange die App offen ist.
import { button, h } from "./dom.js";
import { newId } from "./modell.js";

let store;
let timers = [];
let sound = null;
let box;

export const clock = (milliseconds) => {
  const total = Math.max(0, Math.ceil(milliseconds / 1000));
  const two = (value) => String(value).padStart(2, "0");
  const hours = Math.floor(total / 3600);
  return `${hours ? hours + ":" : ""}${two(Math.floor((total % 3600) / 60))}:${two(total % 60)}`;
};

const save = () => store.setValue("timer", timers);

function ring() {
  navigator.vibrate?.([400, 200, 400, 200, 400]);
  if (!sound) return;
  for (const [index, pitch] of [880, 1175, 880, 1175].entries()) {
    const at = sound.currentTime + index * 0.35;
    const tone = sound.createOscillator();
    const volume = sound.createGain();
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(0.4, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    tone.connect(volume).connect(sound.destination);
    tone.start(at);
    tone.stop(at + 0.32);
  }
}

function tick() {
  const now = Date.now();
  for (const timer of timers) {
    const row = box.querySelector(`[data-timer="${timer.id}"]`);
    if (!row) continue;
    const over = timer.end <= now;
    row.classList.toggle("fertig", over);
    row.querySelector("time").textContent = over
      ? "Fertig"
      : clock(timer.end - now);
    row.querySelector(".knopf span").textContent = over ? "Aus" : "Stopp";
    // Alle vier Sekunden erneut klingeln, höchstens drei Minuten lang.
    if (over && now - timer.end < 180000 && now - (timer.rang ?? 0) > 4000) {
      if (!timer.rang) row.setAttribute("role", "alert");
      timer.rang = now;
      ring();
    }
  }
}

function show() {
  box.replaceChildren(
    ...timers.map((timer) =>
      h(
        "div",
        { class: "timer", "data-timer": timer.id },
        h("a", { href: timer.link }, timer.label),
        h("time", {}),
        button("Stopp", () => {
          timers = timers.filter((other) => other !== timer);
          save();
          show();
        }),
      ),
    ),
  );
  document.body.classList.toggle("mit-timer", timers.length > 0);
  tick();
}

export function startTimer(label, seconds, link) {
  // Töne sind im Browser erst nach einem Fingertipp erlaubt, also hier.
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (Context) sound ??= new Context();
  sound?.resume();
  timers.push({ id: newId(), label, link, end: Date.now() + seconds * 1000 });
  save();
  show();
}

export async function initTimers(appStore) {
  store = appStore;
  box = h("aside", { class: "timerleiste", "aria-label": "Timer" });
  const saved = (await store.value("timer")) ?? [];
  // Längst abgelaufene Timer vom letzten Mal nicht mehr klingeln lassen.
  timers = saved.filter((timer) => timer.end > Date.now() - 600000);
  document.body.append(box);
  show();
  setInterval(tick, 500);
}
