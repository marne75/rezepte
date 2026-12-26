// Zugriff auf GitHub direkt aus dem Browser. Der Zugangsschlüssel geht nur
// an api.github.com und steht nie in einer Fehlermeldung.

export class GitHubError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const messages = {
  401: "GitHub nimmt den Zugangsschlüssel nicht an. Vielleicht ist er abgelaufen. Lege in den Einstellungen einen neuen an.",
  403: "Der Zugangsschlüssel darf das nicht. Er braucht bei „Contents“ das Recht „Read and write“.",
  404: "GitHub findet diesen Bereich nicht, oder der Zugangsschlüssel gilt nicht für ihn.",
  409: "Auf GitHub hat sich gerade etwas geändert. Versuche es noch einmal.",
  422: "Auf GitHub hat sich gerade etwas geändert. Versuche es noch einmal.",
  429: "GitHub ist gerade ausgelastet. Versuche es in ein paar Minuten noch einmal.",
};

export function toBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
export const utf8 = (value) => new TextEncoder().encode(value);

// Prüfsumme, unter der Git eine Datei führt. Spart unnötiges Hochladen.
export async function gitSha(bytes) {
  const head = utf8(`blob ${bytes.length}\0`);
  const all = new Uint8Array(head.length + bytes.length);
  all.set(head);
  all.set(bytes, head.length);
  const hash = await crypto.subtle.digest("SHA-1", all);
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function createGitHub(token, fetcher = (...args) => fetch(...args)) {
  async function request(method, path, { body, raw = false } = {}) {
    let response;
    try {
      response = await fetcher("https://api.github.com" + path, {
        method,
        cache: "no-store",
        headers: {
          Accept: raw
            ? "application/vnd.github.raw+json"
            : "application/vnd.github+json",
          Authorization: "Bearer " + token,
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: body && JSON.stringify(body),
      });
    } catch {
      throw new GitHubError("Keine Verbindung zu GitHub. Bist du online?", 0);
    }
    if (!response.ok) {
      const limited =
        response.status === 403 &&
        (response.headers.get("x-ratelimit-remaining") === "0" ||
          response.headers.has("retry-after"));
      const status = limited ? 429 : response.status;
      throw new GitHubError(
        messages[status] ?? `GitHub meldet einen Fehler (${status}).`,
        status,
      );
    }
    if (raw) return new Uint8Array(await response.arrayBuffer());
    return response.json();
  }

  const missingIsNull = (promise) =>
    promise.catch((error) => {
      if (error.status === 404) return null;
      throw error;
    });

  return {
    user: () => request("GET", "/user"),
    repo: (repo) => missingIsNull(request("GET", `/repos/${repo}`)),
    // Alle Dateien der privaten Sammlung als Map von Pfad auf Prüfsumme.
    // Prüft jedes Mal, ob der Bereich noch privat ist: Er könnte nach dem
    // Verbinden auf öffentlich gestellt worden sein.
    async files(repo) {
      const { default_branch: branch, private: isPrivate } = await request(
        "GET",
        `/repos/${repo}`,
      );
      if (isPrivate !== true)
        throw new GitHubError(
          "Der Bereich mit deiner Sammlung ist öffentlich. Der Abgleich ist angehalten, bis du ihn auf GitHub wieder auf „Private“ stellst.",
          0,
        );
      let tree;
      try {
        tree = await request(
          "GET",
          `/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
        );
      } catch (error) {
        // Ein ganz leerer Bereich hat noch keinen Stand.
        if (error.status === 409 || error.status === 404) return new Map();
        throw error;
      }
      if (tree.truncated)
        throw new GitHubError("Die Sammlung ist zu groß für den Abgleich.", 0);
      return new Map(
        tree.tree
          .filter((entry) => entry.type === "blob")
          .map((entry) => [entry.path, entry.sha]),
      );
    },
    async folder(repo, path) {
      const entries = await missingIsNull(
        request("GET", `/repos/${repo}/contents/${path}`),
      );
      return entries && new Map(entries.map((item) => [item.name, item.sha]));
    },
    blob: (repo, sha) =>
      request("GET", `/repos/${repo}/git/blobs/${sha}`, { raw: true }),
    async put(repo, path, bytes, sha, message) {
      const result = await request("PUT", `/repos/${repo}/contents/${path}`, {
        body: { message, content: toBase64(bytes), sha: sha ?? undefined },
      });
      return result.content.sha;
    },
    remove: (repo, path, sha, message) =>
      request("DELETE", `/repos/${repo}/contents/${path}`, {
        body: { message, sha },
      }),
  };
}
