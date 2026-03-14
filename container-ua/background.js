// Load config from storage and keep in memory
let containerUAMap = {};

const loadConfig = async () => {
  const result = await browser.storage.local.get("containerUAMap");
  containerUAMap = result.containerUAMap || {};
};

// Initial load
loadConfig();

// Reload config when storage changes
browser.storage.onChanged.addListener((changes) => {
  if (changes.containerUAMap) {
    containerUAMap = changes.containerUAMap.newValue || {};
  }
});

// Spoof User-Agent header per container
browser.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    const ua = containerUAMap[details.cookieStoreId];
    if (!ua) return {};

    return {
      requestHeaders: details.requestHeaders.map((h) =>
        h.name.toLowerCase() === "user-agent" ? { ...h, value: ua } : h
      ),
    };
  },
  { urls: ["<all_urls>"] },
  ["blocking", "requestHeaders"]
);

// Respond to content script asking for the UA for its container
browser.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === "getUA") {
    const ua = containerUAMap[sender.tab?.cookieStoreId] || null;
    return Promise.resolve({ ua });
  }
});
