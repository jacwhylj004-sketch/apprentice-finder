// Keeps a complete copy of the app on this computer so that it works offline. A new version is used only after every file has
// arrived and matched its checksum, so an update can never leave a mixture of old and new.
'use strict';
const META = 'apprenticefinder-meta', base = new URL('./', self.location).href;
const active = async () => { const r = await (await caches.open(META)).match(base + 'active'); return r ? r.text() : null; };
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
async function fetchVersion(tell) {
  const r = await fetch(base + 'update.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('The update list could not be downloaded. Try again later.');
  const list = await r.json(), name = 'apprenticefinder-' + list.build, old = await active(), from = old ? await caches.open(old) : null; if (old === name) return name; await caches.delete(name); const to = await caches.open(name); let n = 0;
  for (const f of list.files) {
    let res = from && await from.match(base + f.path), data = res && await res.arrayBuffer(); if (!data || await hex(data) !== f.sha256) { res = await fetch(base + f.path + '?v=' + list.build, { cache: 'no-store' }); data = await res.arrayBuffer(); if (!res.ok || await hex(data) !== f.sha256) { await caches.delete(name); throw new Error('The update is still being published. Try again in a few minutes.'); } }
    await to.put(base + f.path, new Response(data, { headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' } })); tell && tell(++n, list.files.length);
  }
  await (await caches.open(META)).put(base + 'active', new Response(name)); for (const k of await caches.keys()) if (k.startsWith('apprenticefinder-') && k !== META && k !== name) await caches.delete(k); return name;
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(active().then(a => a || fetchVersion())); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(base) || u.searchParams.has('t')) return;
  e.respondWith((async () => { const a = await active(), path = u.pathname.slice(new URL(base).pathname.length) || 'index.html', hit = a && await (await caches.open(a)).match(base + path); return hit || fetch(e.request); })());
});
self.addEventListener('message', e => { if (e.data !== 'update') return; const say = m => e.source.postMessage(m); e.waitUntil(fetchVersion((a, b) => say({ done: a, of: b })).then(() => say({ ready: true }), x => say({ error: x.message === 'Failed to fetch' ? 'The download stopped. Check your internet and try again.' : x.message }))); });
