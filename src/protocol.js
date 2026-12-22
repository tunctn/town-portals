// Town Portals protocol v1. No dependencies: use it with any engine.
// See PROTOCOL.md.

const MAX_NAME = 40;

/** A URL a portal may link to: https, or http on this machine for development. */
export function safeUrl(value) {
  try {
    const url = new URL(value);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

/** The address to open when a player steps through. */
export function travelUrl(destination, self = {}) {
  const url = safeUrl(destination);
  if (!url) return null;
  url.searchParams.set("portal", "1");
  if (safeUrl(self.url)) url.searchParams.set("from", self.url);
  if (self.name) url.searchParams.set("name", self.name.slice(0, MAX_NAME));
  return url.href;
}

/** Who sent the player here, or null. All of it is untrusted input. */
export function readArrival(search = globalThis.location?.search ?? "") {
  const query = new URLSearchParams(search);
  if (query.get("portal") !== "1") return null;
  const from = safeUrl(query.get("from"));
  const name = (query.get("name") ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, MAX_NAME);
  return { from: from?.href ?? null, host: from?.host ?? null, name: name || from?.host || null };
}

/**
 * Where the way back leads. A town from your own copy of portals.json keeps its
 * listed name and picture. Any other town is shown by its host name only: the
 * link's `name` is not trusted, and no picture is loaded from a stranger.
 */
export function resolveArrival(arrival, registry = []) {
  const from = safeUrl(arrival?.from);
  if (!from) return null;
  const at = (url) => url.origin + url.pathname.replace(/\/?(index\.html)?$/, "/");
  // Takes the list, or the whole portals.json.
  const towns = Array.isArray(registry) ? registry : (registry?.portals ?? []);
  const known = towns.find((town) => {
    const listed = safeUrl(town.url);
    return listed && at(from).startsWith(at(listed));
  });
  return {
    url: from.href,
    name: known?.name ?? from.host,
    image: known?.image ?? null,
    listed: !!known,
  };
}
