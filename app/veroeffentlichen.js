// Lädt ein einzelnes Rezept auf die öffentliche Rezeptseite hoch oder nimmt
// es wieder herunter.
import { gitSha, utf8 } from "./github.js";
import { slugify } from "./modell.js";
import { fingerprint, recipePage } from "./webseite.js";

const reserved = new Set(["app"]);
export const pageUrl = (site, slug) => `${site.base}${slug}/`;
export const siteFor = (owner, repo) => ({
  repo: `${owner}/${repo}`,
  base: `https://${owner.toLowerCase()}.github.io/${repo}/`,
});

async function freeSlug(api, repo, title) {
  const base = slugify(title);
  for (let count = 1; count <= 50; count++) {
    const slug = count === 1 ? base : `${base}-${count}`;
    if (!reserved.has(slug) && !(await api.folder(repo, slug))) return slug;
  }
  throw Error("Es gibt schon zu viele Rezepte mit diesem Namen.");
}

export async function publish(api, site, recipe, photo, withDevice) {
  const slug =
    recipe.published?.slug ?? (await freeSlug(api, site.repo, recipe.title));
  const existing = (await api.folder(site.repo, slug)) ?? new Map();
  const url = pageUrl(site, slug);
  const content = photo ? recipe : { ...recipe, photoId: null };
  const mark = await fingerprint(content, withDevice);
  const page = recipePage(content, {
    url,
    withDevice,
    mark,
    date: new Date().toISOString().slice(0, 10),
  });
  const put = async (name, bytes) => {
    if (existing.get(name) === (await gitSha(bytes))) return;
    await api.put(
      site.repo,
      `${slug}/${name}`,
      bytes,
      existing.get(name),
      `Rezept ${slug} hochgeladen`,
    );
  };
  // Erst das Foto, damit die Seite nie auf ein fehlendes Bild zeigt.
  if (photo) await put("foto.jpg", new Uint8Array(await photo.arrayBuffer()));
  await put("index.html", utf8(page));
  return { slug, at: Date.now(), withDevice, fingerprint: mark };
}

export async function unpublish(api, site, slug) {
  const existing = (await api.folder(site.repo, slug)) ?? new Map();
  // Zuerst die Seite selbst, dann ihre Bilder.
  const names = [...existing.keys()].sort(
    (a, b) => (b === "index.html") - (a === "index.html"),
  );
  for (const name of names)
    await api.remove(
      site.repo,
      `${slug}/${name}`,
      existing.get(name),
      `Rezept ${slug} entfernt`,
    );
}

// Wartet, bis GitHub Pages den neuen Stand ausliefert.
export async function waitUntilLive(
  url,
  mark,
  { tries = 40, pause = 5000 } = {},
) {
  for (let i = 0; i < tries; i++) {
    try {
      const response = await fetch(`${url}?stand=${mark}-${i}`, {
        cache: "no-store",
      });
      if (response.ok && (await response.text()).includes(mark)) return true;
    } catch {
      // Kurz offline: weiter versuchen.
    }
    await new Promise((resolve) => setTimeout(resolve, pause));
  }
  return false;
}
