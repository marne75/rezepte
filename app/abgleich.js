// Abgleich der Sammlung mit dem privaten GitHub-Bereich.
// Grundsatz: Es geht nichts verloren. Wurde ein Rezept auf zwei Geräten
// geändert, gewinnt die neuere Fassung, die andere bleibt als Kopie.
import { readStock, stockList, stockPath } from "./bestand.js";
import { listPath, mergeItems, readItems } from "./einkauf.js";
import { gitSha, utf8 } from "./github.js";
import { menuPath, readMenus } from "./menue.js";
import { newId, readRecipe } from "./modell.js";
import { readTrials, trialList, trialPath } from "./versuche.js";
import { planPath, readPlan } from "./wochenplan.js";

const recipePath = (id) => `rezepte/${id}.json`;
export const photoPath = (id) => `fotos/${id}.jpg`;
const encode = (recipe) => utf8(JSON.stringify(recipe, null, 2) + "\n");

export function asCopy(recipe, suffix, now = Date.now()) {
  return {
    ...recipe,
    id: newId(),
    title: `${recipe.title} (${suffix})`,
    published: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

async function pull(store, api, repo, files, result) {
  for (const [path, sha] of files) {
    const id = path.match(/^rezepte\/([A-Za-z0-9-]{1,64})\.json$/)?.[1];
    if (!id) continue;
    const local = await store.get(id);
    if (local?.baseSha === sha) continue;
    if (local?.purged) {
      await store.rebase(id, sha);
      continue;
    }
    let remote;
    try {
      remote = readRecipe(
        JSON.parse(new TextDecoder().decode(await api.blob(repo, sha))),
      );
      if (remote.id !== id) throw Error("Falsche Kennung.");
    } catch (error) {
      if (error.status !== undefined) throw error;
      result.unreadable.push(id);
      continue;
    }
    if (!local) {
      await store.applyRemote(remote, sha, null);
      result.received++;
      continue;
    }
    if (!local.dirty) {
      // Jede Änderung erhöht updatedAt. Ein älterer Stand ist eine
      // verspätete Antwort von GitHub und darf nichts überschreiben.
      if (remote.updatedAt < local.recipe.updatedAt) continue;
      await store.applyRemote(remote, sha, local.rev);
      result.received++;
      continue;
    }
    if ((await gitSha(encode(local.recipe))) === sha) {
      await store.markSynced(id, local.rev, sha);
      continue;
    }
    // Beidseitig geändert. Bearbeiten schlägt Löschen.
    const localDeleted = local.recipe.deletedAt !== null;
    const remoteDeleted = remote.deletedAt !== null;
    const remoteWins =
      localDeleted === remoteDeleted
        ? remote.updatedAt > local.recipe.updatedAt
        : localDeleted;
    const loser = remoteWins ? local.recipe : remote;
    if (loser.deletedAt === null) {
      await store.save(asCopy(loser, "andere Fassung"));
      result.copies++;
    }
    if (remoteWins) await store.applyRemote(remote, sha, local.rev);
    else await store.rebase(id, sha);
  }
}

async function push(store, api, repo, files, result) {
  for (const entry of await store.all()) {
    const { id } = entry;
    const path = recipePath(id);
    if (entry.purged) {
      if (files.has(path))
        await api.remove(repo, path, files.get(path), "Rezept gelöscht");
      const { photoId } = entry.recipe;
      const shared = (await store.all()).some(
        (other) => other.id !== id && other.recipe.photoId === photoId,
      );
      if (photoId && !shared) {
        const photo = photoPath(photoId);
        if (files.has(photo))
          await api.remove(repo, photo, files.get(photo), "Foto gelöscht");
        await store.removePhoto(photoId);
      }
      await store.remove(id);
      continue;
    }
    if (entry.baseSha && !files.has(path) && !entry.dirty) {
      // Auf einem anderen Gerät endgültig gelöscht.
      if (entry.recipe.deletedAt !== null) {
        await store.remove(id);
        continue;
      }
    } else if (!entry.dirty) continue;
    const { photoId } = entry.recipe;
    if (photoId && !files.has(photoPath(photoId))) {
      const photo = await store.photo(photoId);
      if (photo) {
        const bytes = new Uint8Array(await photo.arrayBuffer());
        files.set(
          photoPath(photoId),
          await api.put(repo, photoPath(photoId), bytes, null, "Foto"),
        );
      }
    }
    const bytes = encode(entry.recipe);
    const sha = await api.put(
      repo,
      path,
      bytes,
      files.get(path),
      "Rezept gespeichert",
    );
    await store.markSynced(id, entry.rev, sha);
    result.sent++;
  }
}

const lists = [
  { name: "einkauf", path: listPath, read: readItems, label: "Einkaufsliste" },
  { name: "wochenplan", path: planPath, read: readPlan, label: "Wochenplan" },
  { name: "menues", path: menuPath, read: readMenus, label: "Menüs" },
  { name: stockList, path: stockPath, read: readStock, label: "Vorrat" },
  { name: trialList, path: trialPath, read: readTrials, label: "Versuche" },
];
async function syncList(store, api, repo, files, result, list) {
  const { name, path, read, label } = list;
  const local = await store.list(name);
  const sha = files.get(path) ?? null;
  if (sha === local.sha && !local.dirty) return;
  let remote = {};
  if (sha) {
    try {
      remote = read(
        JSON.parse(new TextDecoder().decode(await api.blob(repo, sha))),
      );
    } catch (error) {
      if (error.status !== undefined) throw error;
      result.unreadable.push(path);
      return;
    }
  }
  const before = JSON.stringify(mergeItems(local.items, {}));
  const { items, rev } = await store.changeList(
    (current) => mergeItems(current, remote),
    name,
  );
  const merged = JSON.stringify(items);
  if (merged !== before) result.received++;
  if (sha && merged === JSON.stringify(mergeItems(remote, {})))
    await store.markListSynced(rev, sha, name);
  else
    await store.markListSynced(
      rev,
      await api.put(
        repo,
        path,
        utf8(JSON.stringify(items, null, 1) + "\n"),
        sha,
        `${label} gespeichert`,
      ),
      name,
    );
}

async function fetchPhotos(store, api, repo, files) {
  for (const { recipe, purged } of await store.all()) {
    const { photoId } = recipe;
    if (purged || !photoId || (await store.photo(photoId))) continue;
    const sha = files.get(photoPath(photoId));
    if (!sha) continue;
    const bytes = await api.blob(repo, sha);
    await store.savePhoto(photoId, new Blob([bytes], { type: "image/jpeg" }));
  }
}

export async function synchronize(store, api, repo) {
  const result = { received: 0, sent: 0, copies: 0, unreadable: [] };
  for (let attempt = 1; ; attempt++) {
    const files = await api.files(repo);
    try {
      result.unreadable = [];
      await pull(store, api, repo, files, result);
      await push(store, api, repo, files, result);
      for (const list of lists)
        await syncList(store, api, repo, files, result, list);
      await fetchPhotos(store, api, repo, files);
      return result;
    } catch (error) {
      // Ein anderes Gerät war schneller: neu lesen und noch einmal.
      if (![409, 422].includes(error.status) || attempt === 3) throw error;
    }
  }
}
