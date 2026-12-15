// Cache hors ligne. Changer VERSION à chaque mise à jour pour que l'iPhone la récupère.
const VERSION = "fonte-3";
const FICHIERS = ["./", "index.html", "style.css", "app.js", "exercices.js", "actualiser.js", "manifest.webmanifest", "icone-180.png", "icone-192.png", "icone-512.png"];
// Sans cache HTTP : GitHub Pages sert tout avec « max-age=600 », et un simple fetch pouvait
// renvoyer l'ancien code pendant dix minutes, voire le remettre dans le cache hors ligne.
const frais = (url) => fetch(new Request(url, { cache: "no-cache", credentials: "same-origin" }));
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(FICHIERS.map((f) => frais(f).then((r) => r.ok && c.put(f, r))))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord (pour recevoir les mises à jour), cache si pas de réseau.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    frais(e.request.url).then((r) => { const copie = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copie)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
