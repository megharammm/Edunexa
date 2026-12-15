// Runs in <head> before the body paints: hide the SSR plain search form
// until the island GlassSearch mounts over it after hydration (no flash
// of the old design on navigation). If the island bundle never mounts
// it, the plain form comes back after a grace period.
document.documentElement.classList.add('island-search-pending');
setTimeout(function () {
  if (!document.querySelector('span.global-search')) {
    document.documentElement.classList.remove('island-search-pending');
  }
}, 6000);
