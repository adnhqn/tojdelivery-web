'use strict';
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('push', event => {
  let data;
  try { data = event.data?.json(); } catch { data = null; }
  const options = {
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    body: typeof data?.body === 'string' ? data.body.slice(0,180) : '',
    tag: /^toj-[0-9a-z-]{1,60}$/.test(data?.tag) ? data.tag : 'tojdelivery',
    data: {link: /^tojdelivery:\/\/[a-z0-9\/-]{1,80}$/.test(data?.link) ? data.link : null},
  };
  const title = typeof data?.title === 'string' && data.title ? data.title.slice(0,80) : 'tojdelivery';
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const link = event.notification.data?.link;
  const [place, id] = link ? link.slice('tojdelivery://'.length).split('/') : [];
  const query = place === 'store' ? `store=${id}` : `open=${place}`;
  event.waitUntil((async()=>{
    const tabs = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const app = tabs.find(c=>new URL(c.url).origin===self.location.origin && !isPublicPage(new URL(c.url)));
    if (app) {
      if (link) app.postMessage({type:'toj-link', link});
      try { return await app.focus(); } catch { }
    }
    return self.clients.openWindow(link ? `/?${query}` : '/');
  })());
});

const store = 'toj-files';
const released = /^\/releases\/([0-9a-f]{64})\//;
const starter = /^\/(startup|push|flutter_bootstrap)\.js$/;
const starters = /src="((?:startup|push|flutter_bootstrap)\.js\?v=[^"]+)"/g;
const isPublicPage = ({pathname}) => /^\/(country|offers|en|tg|uz)(\/|$)/.test(pathname);

self.addEventListener('message', event => {
  if (event.data?.type !== 'toj-files' || !Array.isArray(event.data.keep)) return;
  const {keep, loaded} = event.data;
  event.waitUntil((async () => {
    const cache = await caches.open(store);
    for (const request of await cache.keys()) {
      const base = new URL(request.url).pathname.match(released)?.[1];
      if (base && !keep.includes(base)) await cache.delete(request);
    }
    const paths = new Set((Array.isArray(loaded) ? loaded : []).map(url => new URL(url))
      .filter(url => url.origin === self.location.origin && keep.includes(url.pathname.match(released)?.[1]))
      .map(url => url.pathname));
    for (const path of paths) {
      if (!await cache.match(path)) await save(cache, path, await fetch(path));
    }
    const shell = await fetch('/');
    const html = await shell.clone().text();
    if (!keep.every(base => html.includes(base))) return;
    const scripts = [...html.matchAll(starters)].map(([, path]) => '/' + path);
    for (const request of await cache.keys()) {
      const {pathname, search} = new URL(request.url);
      if (starter.test(pathname) && !scripts.includes(pathname + search)) await cache.delete(request);
    }
    for (const path of scripts) {
      if (!await cache.match(path)) await save(cache, path, await fetch(path));
    }
    await save(cache, '/', shell);
  })().catch(() => {}));
});

async function save(cache, path, response) {
  if (response.status !== 200 || response.type !== 'basic') return;
  await cache.put(path, response);
}

self.addEventListener('fetch', event => {
  const {request} = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (released.test(url.pathname)) event.respondWith(file(request, url.pathname));
  else if (starter.test(url.pathname) && url.search.startsWith('?v=')) event.respondWith(file(request, url.pathname + url.search));
  else if (request.mode === 'navigate' && !isPublicPage(url)) event.respondWith(page(request));
});

async function file(request, path) {
  try {
    const response = await fetch(request, {cache: 'force-cache'});
    return response.ok ? response : await fetch(request, {cache: 'reload'});
  } catch (error) {
    const kept = await caches.open(store).then(cache => cache.match(path)).catch(() => null);
    if (kept) return kept;
    throw error;
  }
}

async function page(request) {
  const online = fetch(request);
  online.catch(() => {});
  const kept = await caches.open(store).then(cache => cache.match('/')).catch(() => null);
  if (!kept) return online;
  const slow = new Promise(done => setTimeout(done, 3000));
  return await Promise.race([online.catch(() => kept), slow]) ?? kept;
}
