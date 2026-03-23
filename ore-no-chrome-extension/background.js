// background.js — ore-no redirect engine

const REDIRECT_TARGET = "https://jawad-dev-1.vercel.app";

// Load blocked sites from storage and rebuild declarativeNetRequest rules
async function rebuildRules() {
  const data = await chrome.storage.local.get("blockedSites");
  const sites = data.blockedSites || [];

  // Remove all existing dynamic rules first
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const existingIds = existing.map((r) => r.id);
  if (existingIds.length > 0) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: existingIds,
    });
  }

  if (sites.length === 0) return;

  const rules = sites.map((site, index) => {
    // Normalize: strip protocol and www
    let host = site
      .replace(/^https?:\/\//i, "")
      .replace(/^www\./i, "")
      .replace(/\/$/, "")
      .trim();
    return {
      id: index + 1,
      priority: 1,
      action: {
        type: "redirect",
        redirect: { url: REDIRECT_TARGET },
      },
      condition: {
        // Match exact host and www variant
        regexFilter: `^https?://(www\\.)?${host.replace(/\./g, "\\.")}(/.*)?$`,
        resourceTypes: ["main_frame"],
      },
    };
  });

  await chrome.declarativeNetRequest.updateDynamicRules({ addRules: rules });
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "SITES_UPDATED") {
    rebuildRules().then(() => sendResponse({ ok: true }));
    return true; // keep channel open for async
  }
});

// Rebuild on startup
chrome.runtime.onStartup.addListener(rebuildRules);
chrome.runtime.onInstalled.addListener(rebuildRules);
