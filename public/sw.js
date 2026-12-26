const CACHE_NAME = "racik-shell-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Biarkan permintaan lintas-origin (Supabase, API eksternal) lewat tanpa campur tangan
  if (url.origin !== self.location.origin) return;

  // Untuk navigasi same-origin, gunakan network-first dengan fallback offline yang rapi
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request)) || (await caches.match("/"));
          if (cached) return cached;
          return new Response(
            `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Racik - Sedang Offline</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #F7F8FC; color: #23263A; margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 24px; }
      main { max-width: 360px; background: #fff; border: 1px solid #E7E8F0; border-radius: 16px; padding: 24px; text-align: center; }
      h1 { font-size: 18px; margin: 0 0 8px; }
      p { font-size: 13px; color: #6B7089; line-height: 1.5; margin: 0 0 16px; }
      button { background: #4C5BD4; color: #fff; border: 0; border-radius: 10px; padding: 10px 16px; font-size: 13px; font-weight: 600; cursor: pointer; }
    </style>
  </head>
  <body>
    <main>
      <h1>Koneksi sedang terputus</h1>
      <p>Racik tidak dapat memuat halaman baru saat ini. Periksa koneksi internet kamu lalu coba lagi.</p>
      <button onclick="location.reload()">Coba Lagi</button>
    </main>
  </body>
</html>`,
            {
              status: 503,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            }
          );
        })
    );
  }
});
