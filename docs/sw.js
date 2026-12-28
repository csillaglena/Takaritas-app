const name = "ragyogo-b7f9e1ea579f",
  files = [
    "./",
    "index.html",
    "app.js",
    "app.css",
    "config.js",
    "manifest.webmanifest",
    "icon.png",
    "small.png",
    "font.ttf",
    "clean.svg",
  ];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(name)
      .then((c) =>
        c.addAll(files.map((f) => new Request(f, { cache: "reload" }))),
      ),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("ragyogo-") && k !== name)
            .map((k) => caches.delete(k)),
        ),
      ),
  );
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method === "GET" &&
    url.href.startsWith(self.registration.scope)
  ) {
    e.respondWith(
      caches
        .open(name)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
  }
};
