// service-worker.js
const CACHE_NAME = 'SeaFishing-cache-v22';
const urlsToCache = [
    '/',
    'index.html',
    'base.css',
    'layout.css',
    'forms.css',
    'tables.css',
    'print.css',
    'responsive.css',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
    'manifest.json',
    'ícone/icon-192.png',
    'ícone/icon-512.png',
    'diagnostico.js',
    'dados.js',
    'print1.js',
    'relatorios.js',
    'grades.js',
    'listas.js',
    'script.js',
    'locais.js',
    'analise_avancada.js',
    'mapa.js',
    'inicio.js',
    'sugestoes.js',
    'seguranca.js',
    'novidades.js',
    'https://cdn.jsdelivr.net/npm/chart.js'
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((nomes) =>
      Promise.all(
        nomes.filter((nome) => nome !== CACHE_NAME).map((nome) => caches.delete(nome))
      )
    )
  );
});

// A versão nova fica à espera até a pedires (botão «Atualizar agora» na app), para não
// interromper o que estás a registar.
self.addEventListener("message", (event) => {
  if (event.data && event.data.tipo === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});