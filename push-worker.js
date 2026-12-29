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
    const app = tabs.find(c=>new URL(c.url).origin===self.location.origin && new URL(c.url).pathname==='/');
    if (app) {
      if (link) app.postMessage({type:'toj-link', link});
      try { return await app.focus(); } catch { }
    }
    return self.clients.openWindow(link ? `/?${query}` : '/');
  })());
});
