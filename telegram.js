(() => {
  'use strict';
  let loading;
  let active = false;

  window.prepareTelegramLogin = () => {
    if (window.Telegram?.Login || loading || location.protocol !== 'https:') return;
    loading = document.createElement('script');
    loading.src = 'https://oauth.telegram.org/js/telegram-login.js?6';
    loading.referrerPolicy = 'strict-origin';
    loading.onerror = () => {
      loading.remove();
      loading = null;
    };
    document.head.append(loading);
  };

  window.openTelegramLogin = (clientId, nonce) => {
    const login = window.Telegram?.Login;
    if (!login) return Promise.resolve(null);
    if (active) return Promise.resolve('');
    active = true;
    return new Promise(resolve => {
      let completed = false;
      const finish = token => {
        if (completed) return;
        completed = true;
        active = false;
        clearTimeout(timer);
        resolve(token);
      };
      const timer = setTimeout(() => {
        finish('');
        login.close();
      }, 120000);
      try {
        login.auth({client_id: clientId, scope: ['profile', 'phone'], nonce, lang: 'ru'},
          data => finish(data?.id_token || ''));
      } catch {
        finish(null);
      }
    });
  };
})();
