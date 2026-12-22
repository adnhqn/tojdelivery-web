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
    tag: /^toj-\d+$/.test(data?.tag) ? data.tag : 'tojdelivery',
    data: {url:'/'},
  };
  event.waitUntil(self.registration.showNotification('tojdelivery', options));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async()=>{
    const tabs = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const app = tabs.find(c=>new URL(c.url).origin===self.location.origin && new URL(c.url).pathname==='/');
    if (app) {
      try { return await app.focus(); } catch { /* The window closed. */ }
    }
    return self.clients.openWindow('/');
  })());
});
