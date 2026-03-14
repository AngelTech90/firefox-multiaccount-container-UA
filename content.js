// Ask background what UA to use for this container
browser.runtime.sendMessage({ type: "getUA" }).then(({ ua }) => {
  if (!ua) return;

  // Override navigator.userAgent before any page script runs
  Object.defineProperty(navigator, "userAgent", {
    get: () => ua,
    configurable: true,
  });

  Object.defineProperty(navigator, "appVersion", {
    get: () => ua.replace("Mozilla/", ""),
    configurable: true,
  });
}).catch(() => {
  // Silently fail if background is not ready
});
