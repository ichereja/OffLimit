const STORAGE_KEY = 'blockedSites';
const CONFIG_KEY = 'blockedPageConfig';
const DEFAULT_CONFIG = {
  title: 'YOU SET THIS LIMIT',
  message: "Don't undo the time you saved yourself."
};

const form = document.getElementById('add-form');
const input = document.getElementById('domain-input');
const list = document.getElementById('site-list');
const empty = document.getElementById('empty-state');
const errorEl = document.getElementById('error');
const currentSection = document.getElementById('current-site');
const currentBtn = document.getElementById('add-current');
const titleInput = document.getElementById('config-title');
const messageInput = document.getElementById('config-message');
const saveStatus = document.getElementById('save-status');

function normalizeDomain(value) {
  let v = value.trim().toLowerCase();
  v = v.replace(/^[a-z]+:\/\//, '');
  v = v.split('/')[0];
  v = v.split('?')[0];
  v = v.split('#')[0];
  v = v.split(':')[0];
  v = v.replace(/\.+$/, '');
  v = v.replace(/^www\./, '');
  return v;
}

function isValidDomain(domain) {
  if (!domain || domain.length > 253) return false;
  return /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(domain);
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = false;
}

function clearError() {
  errorEl.textContent = '';
  errorEl.hidden = true;
}

async function getSites() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || [];
}

async function setSites(sites) {
  await chrome.storage.local.set({ [STORAGE_KEY]: sites });
}

function getRoot(domain) {
  const labels = domain.split('.');
  let tldCount = 1;
  if (labels.length >= 3) {
    const last = labels[labels.length - 1];
    const prev = labels[labels.length - 2];
    if (last.length <= 3 && prev.length <= 3) tldCount = 2;
  }
  return labels.slice(0, labels.length - tldCount).join('.');
}

function domainCovers(host, blocked) {
  const hostRoot = getRoot(host);
  const blockedRoot = getRoot(blocked);
  return hostRoot === blockedRoot || hostRoot.endsWith('.' + blockedRoot);
}

async function applyAndMaybeReload(addedDomain) {
  await chrome.runtime.sendMessage({ type: 'sync-rules' });
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id || !tab.url) return;
  let host;
  try { host = normalizeDomain(new URL(tab.url).hostname); } catch { return; }
  if (host && domainCovers(host, addedDomain)) {
    chrome.tabs.reload(tab.id);
  }
}

function renderList(sites) {
  list.innerHTML = '';
  if (sites.length === 0) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  for (const domain of sites) {
    const li = document.createElement('li');

    const span = document.createElement('span');
    span.className = 'domain';
    span.textContent = domain;

    const button = document.createElement('button');
    button.className = 'remove';
    button.type = 'button';
    button.textContent = 'Remove';
    button.addEventListener('click', async () => {
      const current = await getSites();
      await setSites(current.filter((d) => d !== domain));
      await refresh();
    });

    li.appendChild(span);
    li.appendChild(button);
    list.appendChild(li);
  }
}

async function getCurrentDomain() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) return null;
    const url = new URL(tab.url);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const domain = normalizeDomain(url.hostname);
    return isValidDomain(domain) ? domain : null;
  } catch {
    return null;
  }
}

async function renderCurrentSite(sites) {
  const domain = await getCurrentDomain();
  if (!domain) {
    currentSection.hidden = true;
    return;
  }
  currentSection.hidden = false;

  if (sites.includes(domain)) {
    currentBtn.disabled = true;
    currentBtn.textContent = `${domain} is already blocked`;
    currentBtn.onclick = null;
    return;
  }

  currentBtn.disabled = false;
  currentBtn.textContent = `Block ${domain}`;
  currentBtn.onclick = async () => {
    const current = await getSites();
    if (current.includes(domain)) return;
    await setSites([...current, domain]);
    await refresh();
    await applyAndMaybeReload(domain);
  };
}

async function refresh() {
  const sites = await getSites();
  renderList(sites);
  await renderCurrentSite(sites);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearError();
  const domain = normalizeDomain(input.value);
  if (!isValidDomain(domain)) {
    showError('Enter a valid domain like example.com');
    return;
  }
  const current = await getSites();
  if (current.includes(domain)) {
    showError(`${domain} is already in the list`);
    return;
  }
  await setSites([...current, domain]);
  input.value = '';
  await refresh();
  await applyAndMaybeReload(domain);
});

input.addEventListener('input', clearError);

async function loadConfig() {
  const stored = (await chrome.storage.local.get(CONFIG_KEY))[CONFIG_KEY] || {};
  titleInput.value = stored.title ?? '';
  messageInput.value = stored.message ?? '';
  titleInput.placeholder = DEFAULT_CONFIG.title;
  messageInput.placeholder = DEFAULT_CONFIG.message;
}

let saveTimer = null;
let savedFlashTimer = null;
function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveStatus.textContent = '';
  saveTimer = setTimeout(async () => {
    const config = {
      title: titleInput.value.trim(),
      message: messageInput.value.trim()
    };
    await chrome.storage.local.set({ [CONFIG_KEY]: config });
    saveStatus.textContent = 'Saved.';
    if (savedFlashTimer) clearTimeout(savedFlashTimer);
    savedFlashTimer = setTimeout(() => { saveStatus.textContent = ''; }, 1500);
  }, 300);
}

titleInput.addEventListener('input', scheduleSave);
messageInput.addEventListener('input', scheduleSave);

refresh();
loadConfig();
