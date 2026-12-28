// Lokaler Speicher. Die Regeln stehen in createStore und gelten für jede
// Ablage mit get/put/delete/all; im Browser ist das IndexedDB.

export function createStore(db) {
  // update läuft in einer Transaktion: Lesen und Schreiben gehören zusammen.
  return {
    get: (id) => db.get("rezepte", id),
    all: () => db.all("rezepte"),
    save(recipe) {
      return db.update("rezepte", recipe.id, (old) => ({
        id: recipe.id,
        // updatedAt wächst immer, auch wenn eine Geräteuhr nachgeht.
        recipe: {
          ...recipe,
          updatedAt: Math.max(Date.now(), (old?.recipe.updatedAt ?? 0) + 1),
        },
        rev: (old?.rev ?? 0) + 1,
        dirty: true,
        baseSha: old?.baseSha ?? null,
        purged: false,
      }));
    },
    // rev === null: Das Rezept war hier unbekannt.
    applyRemote(recipe, sha, rev) {
      return db.update("rezepte", recipe.id, (old) =>
        (old?.rev ?? null) !== rev
          ? old
          : {
              id: recipe.id,
              recipe,
              rev: (rev ?? 0) + 1,
              dirty: false,
              baseSha: sha,
              purged: false,
            },
      );
    },
    markSynced: (id, rev, sha) =>
      db.update(
        "rezepte",
        id,
        (old) => old && { ...old, baseSha: sha, dirty: old.rev !== rev },
      ),
    rebase: (id, sha) =>
      db.update("rezepte", id, (old) => old && { ...old, baseSha: sha }),
    purge: (id) =>
      db.update(
        "rezepte",
        id,
        (old) => old && { ...old, purged: true, rev: old.rev + 1 },
      ),
    remove: (id) => db.delete("rezepte", id),
    // Neuer Bereich auf GitHub: alles gilt als noch nicht abgeglichen.
    async resetSync() {
      for (const { id } of await db.all("rezepte"))
        await db.update(
          "rezepte",
          id,
          (old) => old && { ...old, baseSha: null, dirty: true },
        );
      for (const name of [
        "einkauf",
        "wochenplan",
        "menues",
        "vorraete",
        "versuche",
      ])
        await db.update(
          "werte",
          name,
          (old) => old && { ...old, sha: null, dirty: true },
        );
    },
    // Einkaufsliste, Wochenplan, Menüs, Vorrat und Versuche: Listen, die je Eintrag abgeglichen werden.
    async list(name = "einkauf") {
      const entry = await db.get("werte", name);
      return entry ?? { items: {}, rev: 0, dirty: false, sha: null };
    },
    changeList: (change, name = "einkauf") =>
      db.update("werte", name, (old) => ({
        id: name,
        items: change(old?.items ?? {}),
        rev: (old?.rev ?? 0) + 1,
        dirty: true,
        sha: old?.sha ?? null,
      })),
    markListSynced: (rev, sha, name = "einkauf") =>
      db.update(
        "werte",
        name,
        (old) => old && { ...old, sha, dirty: old.rev !== rev },
      ),
    photo: async (id) => (await db.get("fotos", id))?.blob ?? null,
    savePhoto: (id, blob) => db.update("fotos", id, () => ({ id, blob })),
    removePhoto: (id) => db.delete("fotos", id),
    value: async (id) => (await db.get("werte", id))?.value ?? null,
    setValue: (id, value) => db.update("werte", id, () => ({ id, value })),
    removeValue: (id) => db.delete("werte", id),
  };
}

const done = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export async function openDatabase(name = "rezeptwerkstatt") {
  const open = indexedDB.open(name, 1);
  open.onupgradeneeded = () => {
    for (const store of ["rezepte", "fotos", "werte"])
      open.result.createObjectStore(store, { keyPath: "id" });
  };
  const database = await done(open);
  // Eine neuere App-Version in einem anderen Fenster nicht blockieren.
  database.onversionchange = () => database.close();
  return {
    get: (store, id) =>
      done(database.transaction(store).objectStore(store).get(id)),
    all: (store) =>
      done(database.transaction(store).objectStore(store).getAll()),
    update: (store, id, change) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(store, "readwrite");
        const table = transaction.objectStore(store);
        let next;
        const read = table.get(id);
        read.onsuccess = () => {
          next = change(read.result);
          if (next && next !== read.result) table.put(next);
        };
        transaction.oncomplete = () => resolve(next);
        transaction.onabort = transaction.onerror = () =>
          reject(transaction.error);
      }),
    delete: (store, id) =>
      done(
        database.transaction(store, "readwrite").objectStore(store).delete(id),
      ),
  };
}

export function memoryDatabase() {
  const stores = { rezepte: new Map(), fotos: new Map(), werte: new Map() };
  return {
    get: async (store, id) => stores[store].get(id),
    all: async (store) => [...stores[store].values()],
    async update(store, id, change) {
      const next = change(stores[store].get(id));
      if (next) stores[store].set(id, next);
      return next;
    },
    delete: async (store, id) => void stores[store].delete(id),
  };
}
