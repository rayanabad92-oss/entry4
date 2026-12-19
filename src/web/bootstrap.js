import { Entry4App } from "./app-controller.js";

window.addEventListener("DOMContentLoaded", () => {
  new Entry4App();
});


if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    const workerUrl = new URL("../../service-worker.js", import.meta.url);
    const appScope = new URL("../../", import.meta.url);
    navigator.serviceWorker.register(workerUrl, { scope: appScope.pathname })
      .catch(error => console.warn("Offline cache registration failed:", error));
  }, { once: true });
}
