/* build-config */

const scope = new URL(self.registration.scope);
const prefix = "odds:" + scope.href + ":";
const core = prefix + "core:" + coreVersion;
const runtime = prefix + "python:" + runtimeVersion;
const pythonUrls = new Set(
  runtimeFiles.map((file) => new URL("python/" + file, scope).href),
);
const shell = new URL("index.html", scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(core)
      .then((cache) =>
        cache.addAll(
          coreFiles.map(
            (file) => new Request(new URL(file, scope), { cache: "reload" }),
          ),
        ),
      ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) => key.startsWith(prefix) && key !== core && key !== runtime,
          )
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;

  if (pythonUrls.has(url.href)) {
    if (request.headers.has("Range")) return;
    event.respondWith(readRuntime(request));
    return;
  }
  if (!url.href.startsWith(scope.href)) return;
  const scopedNavigation =
    request.mode === "navigate" &&
    (url.pathname === scope.pathname ||
      url.pathname === new URL(shell).pathname);
  if (scopedNavigation) {
    event.respondWith(readCore(shell, request));
    return;
  }
  if (coreFiles.some((file) => new URL(file, scope).href === url.href)) {
    event.respondWith(readCore(request, request));
  }
});

async function readCore(key, request) {
  try {
    const cached = await caches.match(key, { cacheName: core });
    if (cached) return cached;
  } catch {
    // An unavailable cache should not block an online request.
  }
  return fetch(request);
}

async function readRuntime(request) {
  let cache;
  try {
    cache = await caches.open(runtime);
    const cached = await cache.match(request);
    if (cached) return cached;
  } catch {
    // The runtime can still run online when storage is unavailable.
  }
  const response = await fetch(request);
  if (cache && response.ok && response.status === 200) {
    try {
      await cache.put(request, response.clone());
    } catch {
      // A quota failure affects future offline loads, not this response.
    }
  }
  return response;
}
