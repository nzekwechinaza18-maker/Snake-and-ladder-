/* Royal Arena cache registration. Live Firebase data is never cached by this layer. */
(() => {
  if (!('serviceWorker' in navigator)) return;
  const register = () => {
    navigator.serviceWorker.register('./service-worker.js', { scope: './', updateViaCache: 'none' })
      .then(registration => {
        console.info('[Royal Arena] Offline cache is ready.', registration.scope);
        registration.update().catch(error => console.debug('[Royal Arena] Cache update check skipped:', error));
      })
      .catch(error => console.warn('[Royal Arena] Offline cache could not start:', error));
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
})();
