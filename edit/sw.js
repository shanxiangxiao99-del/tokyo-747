/* Serves the visitor's own version of the game under edit/run/: files he has changed come from his browser, everything else from ../game/. */
const GAME = new URL('../game/', self.location).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const m = new URL(e.request.url).pathname.match(/\/edit\/run\/(.*)$/);
  if (m && e.request.method === 'GET') e.respondWith(serve(decodeURIComponent(m[1]) || 'index.html'));
});
/* tells the page around it when something in the game goes wrong */
const HOOK = `<script>addEventListener('error',e=>parent.postMessage({err:e.message||'?',file:(e.filename||'').split('/').pop().split('?')[0],line:e.lineno},'*'));addEventListener('unhandledrejection',e=>parent.postMessage({err:String(e.reason&&e.reason.message||e.reason),file:'',line:0},'*'))</script>`;
const serve = async (name) => {
  const box = await caches.open('tokyo747-mine');
  let r = await box.match(new URL('mine/' + name, self.registration.scope).href);
  if (!r) r = await fetch(GAME + name, { cache: 'no-cache' });
  if (name !== 'index.html' || !r.ok) return r;
  const t = (await r.text()).replace('<head>', '<head>' + HOOK);
  return new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};
