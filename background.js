// background.js

// Keep stats: one entry per tabId
// tabStats = { "123": { total: 5, perHost: { "google-analytics.com": 3, "googleads.g.doubleclick.net": 2 } } }
const tabStats = {};

// Helper: record that a request was blocked on some tab
function recordBlockedRequest(tabId, url) {
  if (tabId < 0 || !url) return;

  let host;
  try {
    host = new URL(url).hostname;   // extract domain
  } catch (e) {
    return;
  }

  const key = String(tabId);

  if (!tabStats[key]) {
    tabStats[key] = { total: 0, perHost: {} };
  }

  const stats = tabStats[key];
  stats.total += 1;
  stats.perHost[host] = (stats.perHost[host] || 0) + 1;

  // Save to session storage so it survives service worker sleep
  chrome.storage.session.set({ tabStats });
}

// 1) Listen whenever any DNR rule matches (i.e., blocked by our rules)
chrome.declarativeNetRequest.onRuleMatchedDebug.addListener(info => {
  console.log("[onRuleMatchedDebug] match:", info);
  const tabId = info.request.tabId;
  const url = info.request.url;
  recordBlockedRequest(tabId, url);
});

// 2) Restore stats from storage when extension wakes up
async function restoreStats() {
  const stored = await chrome.storage.session.get("tabStats");
  if (stored && stored.tabStats) {
    Object.assign(tabStats, stored.tabStats);
  }
}

// Called on install and on first load
chrome.runtime.onInstalled.addListener(restoreStats);
restoreStats();

// 3) Clean up when a tab is closed
chrome.tabs.onRemoved.addListener(tabId => {
  const key = String(tabId);
  if (tabStats[key]) {
    delete tabStats[key];
    chrome.storage.session.set({ tabStats });
  }
});

// 4) Respond to popup asking: "give me stats for tab X"
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "getStatsForTab") {
    const key = String(message.tabId);
    const stats = tabStats[key] || { total: 0, perHost: {} };
    sendResponse(stats);
    // return true is only needed if we use async, here it's ok either way
  }
});
