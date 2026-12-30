const startup = document.getElementById('startup');
const bootstrap = document.querySelector('script[src^="flutter_bootstrap.js"]');

const startupCopy = {
  ru: ['Не удалось загрузить приложение.', 'Повторить'],
  en: ['Could not load the app.', 'Retry'],
  tg: ['Барнома бор нашуд.', 'Аз нав кӯшиш кардан'],
  uz: ['Ilova yuklanmadi.', 'Qayta urinish'],
};
const slowStart = window.setTimeout(showRetry, 30000);

function showRetry() {
  window.clearTimeout(slowStart);
  if (startup.querySelector?.('button')) return;
  const language = navigator.language?.split('-')[0];
  const [message, label] = startupCopy[language] ?? startupCopy.ru;
  startup.lang = startupCopy[language] ? language : 'ru';
  const text = document.createElement('span');
  text.textContent = message;
  const button = document.createElement('button');
  button.textContent = label;
  button.addEventListener('click', () => window.location.reload());
  startup.replaceChildren(text, button);
}

function scriptFailed(event) {
  const element = event.target;
  if (element?.tagName === 'SCRIPT' && element.src &&
      new URL(element.src).pathname.endsWith('/main.dart.js')) showRetry();
}

bootstrap.addEventListener('error', showRetry, { once: true });
window.addEventListener('error', scriptFailed, true);
window.addEventListener('flutter-first-frame', () => {
  window.clearTimeout(slowStart);
  window.removeEventListener('error', scriptFailed, true);
  startup.remove();
  keepFiles();
}, { once: true });

function keepFiles() {
  if (!window.tojFiles || !navigator.serviceWorker) return;
  const later = window.requestIdleCallback ?? (run => window.setTimeout(run, 2000));
  later(async () => {
    try {
      await navigator.serviceWorker.register('/push-worker.js', { scope: '/', updateViaCache: 'none' });
      const { active } = await navigator.serviceWorker.ready;
      const code = document.querySelector('link[rel="preload"][as="script"]')?.getAttribute('href').split('/')[1];
      const loaded = performance.getEntriesByType('resource').map(({ name }) => name)
        .filter(name => name.startsWith(location.origin + '/releases/'));
      active.postMessage({ type: 'toj-files', keep: [...window.tojFiles, code], loaded });
    } catch { }
  });
}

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
