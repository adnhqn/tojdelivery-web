const startup = document.getElementById('startup');
const bootstrap = document.querySelector('script[src^="flutter_bootstrap.js"]');

bootstrap.addEventListener('error', () => {
  startup.textContent = 'Не удалось загрузить tojdelivery. Обновите страницу.';
});

window.addEventListener('flutter-first-frame', () => startup.remove(), { once: true });

let installPrompt;
let installed = false;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener('appinstalled', () => {
  installed = true;
  installPrompt = undefined;
});
window.tojCanInstall = () =>
  !installed && !window.matchMedia('(display-mode: standalone)').matches && !navigator.standalone;
window.tojInstallApp = async () => {
  if (!window.tojCanInstall()) return 'installed';
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = undefined;
    await prompt.prompt();
    if ((await prompt.userChoice).outcome === 'accepted') {
      installed = true;
      return 'installed';
    }
    return 'dismissed';
  }
  const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isAppleMobile ? 'ios' : 'manual';
};
