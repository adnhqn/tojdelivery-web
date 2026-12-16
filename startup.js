const startup = document.getElementById('startup');
const bootstrap = document.querySelector('script[src^="flutter_bootstrap.js"]');

bootstrap.addEventListener('error', () => {
  startup.textContent = 'Не удалось загрузить tojdelivery. Обновите страницу.';
});

window.addEventListener('flutter-first-frame', () => startup.remove(), { once: true });
