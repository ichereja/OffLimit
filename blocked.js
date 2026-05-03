const CONFIG_KEY = 'blockedPageConfig';
const DEFAULTS = {
  title: 'YOU SET THIS LIMIT',
  message: "Don't undo the time you saved yourself."
};

const titleEl = document.getElementById('title');
const messageEl = document.getElementById('message');
const backBtn = document.getElementById('back-btn');

backBtn.addEventListener('click', () => {
  if (history.length > 1) {
    history.back();
  } else {
    window.close();
  }
});

async function applyConfig() {
  const stored = (await chrome.storage.local.get(CONFIG_KEY))[CONFIG_KEY] || {};
  const title = stored.title?.trim() || DEFAULTS.title;
  const message = stored.message?.trim() || DEFAULTS.message;
  titleEl.textContent = title;
  messageEl.textContent = message;
  document.title = title;
}

applyConfig();

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[CONFIG_KEY]) {
    applyConfig();
  }
});
