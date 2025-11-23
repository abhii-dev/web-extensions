const HIGHLIGHT_KEY = "whs_highlights";


function getHighlights() {
  return new Promise((resolve) => {
    chrome.storage.local.get([HIGHLIGHT_KEY], (result) => {
      const stored = result[HIGHLIGHT_KEY];
      if (Array.isArray(stored)) {
        resolve(stored);
      } else {
        resolve([]);
      }
    });
  });
}


function setHighlights(highlights) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [HIGHLIGHT_KEY]: highlights }, () => resolve());
  });
}


function createId() {
  return `h_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return;

  if (message.type === "SAVE_HIGHLIGHT") {
    (async () => {
      const list = await getHighlights();
      const now = new Date().toISOString();
      const newItem = {
        id: createId(),
        text: message.text || "",
        url: message.url || (sender.tab && sender.tab.url) || "",
        context: message.context || "",
        createdAt: now
      };
      list.unshift(newItem);
      await setHighlights(list);
      sendResponse({ ok: true, highlight: newItem });
    })();
    return true;
  }

  if (message.type === "DELETE_HIGHLIGHT") {
    (async () => {
      const list = await getHighlights();
      const filtered = list.filter((item) => item.id !== message.id);
      await setHighlights(filtered);
      sendResponse({ ok: true });
    })();
    return true;
  }
});
