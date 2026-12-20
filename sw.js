const cache = "RecallOS-v2-" + self.registration.scope;
const assets = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon.svg",
  "style.css",
  "js/landscape.js",
  "js/backup.js",
  "js/editor.js",
  "js/views.js",
  "js/app.js",
  "js/ui.js",
  "js/model.js",
  "js/db.js",
  "vendor/auto-render.min.js",
  "vendor/LICENSE",
  "vendor/lucide.min.js",
  "vendor/inter-latin-wght-normal.woff2",
  "vendor/LICENSE-MPL",
  "vendor/katex.min.css",
  "vendor/purify.min.js",
  "vendor/katex.min.js",
  "vendor/marked.esm.js",
  "vendor/browser.js",
  "vendor/fonts/KaTeX_Size1-Regular.woff2",
  "vendor/fonts/KaTeX_AMS-Regular.woff2",
  "vendor/fonts/KaTeX_Typewriter-Regular.woff2",
  "vendor/fonts/KaTeX_Main-Bold.woff2",
  "vendor/fonts/KaTeX_Fraktur-Bold.woff2",
  "vendor/fonts/KaTeX_Math-BoldItalic.woff2",
  "vendor/fonts/KaTeX_Main-BoldItalic.woff2",
  "vendor/fonts/KaTeX_Caligraphic-Bold.woff2",
  "vendor/fonts/KaTeX_Caligraphic-Regular.woff2",
  "vendor/fonts/KaTeX_Script-Regular.woff2",
  "vendor/fonts/KaTeX_Fraktur-Regular.woff2",
  "vendor/fonts/KaTeX_SansSerif-Bold.woff2",
  "vendor/fonts/KaTeX_Main-Italic.woff2",
  "vendor/fonts/KaTeX_Size4-Regular.woff2",
  "vendor/fonts/KaTeX_SansSerif-Regular.woff2",
  "vendor/fonts/KaTeX_Size2-Regular.woff2",
  "vendor/fonts/KaTeX_Size3-Regular.woff2",
  "vendor/fonts/KaTeX_SansSerif-Italic.woff2",
  "vendor/fonts/KaTeX_Main-Regular.woff2",
  "vendor/fonts/KaTeX_Math-Italic.woff2",
];
self.oninstall = (e) =>
  e.waitUntil(caches.open(cache).then((c) => c.addAll(assets)));
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                k.startsWith("RecallOS-") &&
                k.endsWith(self.registration.scope) &&
                k !== cache,
            )
            .map((k) => caches.delete(k)),
        ),
      ),
  );
self.onmessage = (e) => {
  if (e.data === "activate") self.skipWaiting();
};
self.onfetch = (e) => {
  if (e.request.method === "GET")
    e.respondWith(
      caches
        .open(cache)
        .then(async (c) => (await c.match(e.request)) || fetch(e.request)),
    );
};
