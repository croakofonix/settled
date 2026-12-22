// Offline cache for Settled. VERSION changes with every build, which ships the update.
const VERSION = "settled-49fbfe8665";
const SHELL = ["./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./lib/pdf.min.js", "./lib/pdf.worker.min.js", "./fonts/fraunces-latin-full-normal.woff2", "./fonts/fraunces-latin-wght-italic.woff2", "./fonts/inter-latin-wght-normal.woff2"];
// Save a file only if it is really ours: a Wi-Fi login page answers every request with its own HTML.
async function store(cache, path) {
  const r = await fetch(path, { cache: "reload" });
  const html = (r.headers.get("content-type") || "").includes("text/html");
  if (!r.ok || r.redirected || html !== path.endsWith(".html")) throw new Error("bad response for " + path);
  if (html && !(await r.clone().text()).includes('name="settled-build" content="' + VERSION + '"')) throw new Error("wrong page for " + path);
  await cache.put(path, r);
}
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(p => store(c, p)))).then(() => self.skipWaiting()).catch(async err => { await caches.delete(VERSION); throw err; })); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("settled-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Always open from the saved copy, so a slow or fake connection can't block or replace the app.
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const root = new URL("./", self.location).pathname;
  const page = req.mode === "navigate" && (url.pathname === root || url.pathname === root + "index.html");
  e.respondWith(caches.open(VERSION).then(c => c.match(page ? "./index.html" : req, { ignoreSearch: true })).then(hit => hit || fetch(req)));
});
