const STORAGE_KEY = 'blockedSites';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

function buildRegexFilter(domain) {
  const root = escapeRegex(getRoot(domain));
  return `^https?://([a-z0-9-]+\\.)*${root}\\.[a-z]{2,}(\\.[a-z]{2,3})?(:\\d+)?(/.*)?$`;
}

async function getBlockedSites() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || [];
}

let compiledRules = [];
let initialized = false;

function compileRules(sites) {
  compiledRules = sites.map((domain) => ({
    domain,
    regex: new RegExp(buildRegexFilter(domain), 'i')
  }));
  initialized = true;
}

async function ensureInitialized() {
  if (initialized) return;
  compileRules(await getBlockedSites());
}

async function updateRules() {
  const sites = await getBlockedSites();
  compileRules(sites);
  const blockedPageUrl = chrome.runtime.getURL('blocked.html');

  const newRules = sites.map((domain, index) => ({
    id: index + 1,
    priority: 1,
    action: {
      type: 'redirect',
      redirect: {
        regexSubstitution: `${blockedPageUrl}#\\0`
      }
    },
    condition: {
      regexFilter: buildRegexFilter(domain),
      resourceTypes: ['main_frame']
    }
  }));

  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.map((rule) => rule.id);

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules: newRules
  });
}

let pending = Promise.resolve();
function queueUpdate() {
  pending = pending.then(updateRules, updateRules);
  return pending;
}

chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  if (!data[STORAGE_KEY]) {
    await chrome.storage.local.set({ [STORAGE_KEY]: [] });
  }
  await queueUpdate();
});

chrome.runtime.onStartup.addListener(queueUpdate);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[STORAGE_KEY]) {
    queueUpdate();
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'sync-rules') {
    queueUpdate().then(() => sendResponse({ ok: true }));
    return true;
  }
});

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0) return;
  const url = details.url;
  if (!/^https?:\/\//.test(url)) return;
  await ensureInitialized();
  for (const rule of compiledRules) {
    if (rule.regex.test(url)) {
      const blockedUrl = chrome.runtime.getURL('blocked.html') + '#' + encodeURIComponent(url);
      chrome.tabs.update(details.tabId, { url: blockedUrl });
      return;
    }
  }
});
