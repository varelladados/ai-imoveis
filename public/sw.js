// Service worker do AÍ! Imóveis: deixa o app abrir sem internet.
// - Páginas: rede primeiro; sem rede, a última cópia guardada ou a tela /offline.
// - Arquivos de /_next/static e ícones: cache primeiro (têm nome com hash, não mudam).
// - /api e qualquer coisa que não seja GET do próprio site: nunca passam por aqui.
// Para trocar o que fica guardado, mude VERSAO. Para tirar o service worker do ar, publique este
// arquivo só com: self.addEventListener("install", () => self.skipWaiting());
//   self.addEventListener("activate", () => self.registration.unregister());
const VERSAO = "v1";
const ESSENCIAIS = `essenciais-${VERSAO}`;
const PAGINAS = `paginas-${VERSAO}`;
const ARQUIVOS = `arquivos-${VERSAO}`;
const MAX_PAGINAS = 40;
const PRIMEIROS = ["/offline", "/manifest.webmanifest", "/icone.svg", "/icone-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(ESSENCIAIS).then((c) => c.addAll(PRIMEIROS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  const atuais = [ESSENCIAIS, PAGINAS, ARQUIVOS];
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => !atuais.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function aparar(nome, max) {
  const c = await caches.open(nome);
  const chaves = await c.keys();
  for (const k of chaves.slice(0, Math.max(0, chaves.length - max))) await c.delete(k);
}

async function pagina(req) {
  try {
    const r = await fetch(req);
    if (r.ok && r.type === "basic") {
      const c = await caches.open(PAGINAS);
      await c.put(req, r.clone());
      aparar(PAGINAS, MAX_PAGINAS);
    }
    return r;
  } catch {
    return (await caches.match(req, { ignoreVary: true })) || (await caches.match("/offline")) || Response.error();
  }
}

async function arquivo(req) {
  const guardado = await caches.match(req);
  if (guardado) return guardado;
  const r = await fetch(req);
  if (r.ok && r.type === "basic") (await caches.open(ARQUIVOS)).put(req, r.clone());
  return r;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") { e.respondWith(pagina(req)); return; }
  if (url.pathname.startsWith("/_next/static/") || /^\/(icone|apple-icon)[\w-]*\.(png|svg)$/.test(url.pathname)) e.respondWith(arquivo(req));
});
