// Service Worker: guarda o app no celular para abrir e funcionar sem internet.
// Ao mudar qualquer arquivo do app, o build troca a VERSAO e o celular baixa a nova versão na próxima vez que tiver sinal.
const VERSAO = '__VERSAO__';
const CACHE_APP = 'checklist-ee-app-' + VERSAO;
const CACHE_FONTES = 'checklist-ee-fontes';

const ARQUIVOS = [
  '/',
  '/index.html',
  '/vendor.js',
  '/lib/jspdf.umd.min.js',
  '/lib/jspdf.plugin.autotable.min.js',
  '/lib/jszip.min.js',
  '/logo.png',
  '/logo-branco.png',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_APP)
      .then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('checklist-ee-app-') && k !== CACHE_APP).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // API (envio à nuvem, lista de relatórios): sempre pela rede, nunca do cache.
  if (url.origin === location.origin && url.pathname.startsWith('/api/')) return;

  // Fontes do Google: usa a cópia guardada; se não houver, tenta a rede e guarda.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(CACHE_FONTES).then(async (c) => {
        const salvo = await c.match(req);
        if (salvo) return salvo;
        try {
          const r = await fetch(req);
          if (r.ok || r.type === 'opaque') c.put(req, r.clone());
          return r;
        } catch (_) {
          return new Response('', { status: 504 });
        }
      })
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // Abertura da página: tenta a rede (pega atualização); sem sinal, abre a cópia guardada.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          if (r.ok) caches.open(CACHE_APP).then((c) => c.put('/index.html', r.clone()));
          return r;
        })
        .catch(() => caches.match('/index.html', { ignoreSearch: true }))
    );
    return;
  }

  // Demais arquivos do app: cache primeiro, rede como reserva.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((salvo) => salvo || fetch(req))
  );
});
