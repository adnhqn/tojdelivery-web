(() => {
  'use strict';
  const ownerKey = 'toj.push.owner';
  let registration;
  let applicationServerKey;
  let owner;
  let generation = 0;
  const ready = async () => {
    const reg = await navigator.serviceWorker.register('/push-worker.js', {
      scope: '/', updateViaCache: 'none'
    });
    const active = await navigator.serviceWorker.ready;
    if (!active.active?.scriptURL.endsWith('/push-worker.js')) {
      const worker = reg.installing || reg.waiting;
      if (!worker) throw new Error('worker');
      await new Promise((resolve, reject) => {
        const check = () => {
          if (worker.state === 'activated') resolve();
          else if (worker.state === 'redundant') reject(new Error('worker'));
        };
        worker.addEventListener('statechange', check);
        check();
      });
    }
    return reg;
  };
  const decode = value => {
    if (!/^B[A-Za-z0-9_-]{86}$/.test(value)) throw new Error('configuration');
    return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='), c=>c.charCodeAt(0));
  };
  async function stop() {
    generation++;
    owner = null;
    localStorage.removeItem(ownerKey);
    const reg = registration || await navigator.serviceWorker?.getRegistration('/');
    if (!reg?.active?.scriptURL.endsWith('/push-worker.js')) return '';
    const current = await reg.pushManager.getSubscription();
    if (!current) return '';
    if (!await current.unsubscribe()) throw new Error('unsubscribe');
    return current.endpoint;
  }
  async function prepare(user, value) {
    if (!user) return 'off';
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (apple && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches) return 'install';
    if (!isSecureContext || !navigator.serviceWorker || !window.PushManager || !window.Notification) return 'unsupported';
    const id = ++generation;
    applicationServerKey = decode(value);
    const reg = await ready();
    if (generation !== id) return 'off';
    registration = reg;
    owner = user;
    const sub = await reg.pushManager.getSubscription();
    if (generation !== id) return 'off';
    const opted = localStorage.getItem(ownerKey) === user;
    const oldKey = sub?.options?.applicationServerKey;
    const matches = oldKey && new Uint8Array(oldKey).length === applicationServerKey.length &&
      new Uint8Array(oldKey).every((b,i)=>b===applicationServerKey[i]);
    if (sub && (!opted || !matches || Notification.permission !== 'granted')) {
      await sub.unsubscribe();
      localStorage.removeItem(ownerKey);
    } else if (sub) return JSON.stringify(sub.toJSON());
    return Notification.permission === 'denied' ? 'blocked' : 'off';
  }
  async function enable(user) {
    if (!registration || user !== owner || !applicationServerKey) return 'off';
    const id = generation;
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permission !== 'granted') return permission === 'denied' ? 'blocked' : 'off';
    if (id !== generation) return 'off';
    const sub = await registration.pushManager.subscribe({userVisibleOnly:true, applicationServerKey});
    if (id !== generation || user !== owner) {
      await sub.unsubscribe();
      return 'off';
    }
    localStorage.setItem(ownerKey, user);
    return JSON.stringify(sub.toJSON());
  }
  const waiting = [];
  let onLink = link => waiting.push(link);
  navigator.serviceWorker?.addEventListener('message', event => {
    if (event.data?.type === 'toj-link' && typeof event.data.link === 'string') onLink(event.data.link);
  });
  window.tojPushLinks = listener => {
    onLink = listener;
    waiting.splice(0).forEach(link => listener(link));
  };
  window.tojWebPush = async (op,user,value) => {
    if (op === 'stop') return await stop();
    if (op === 'enable') return await enable(user);
    if (op === 'prepare') return await prepare(user,value);
    throw new Error('operation');
  };
})();
