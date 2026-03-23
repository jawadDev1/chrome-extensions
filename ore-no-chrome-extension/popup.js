// popup.js

const input    = document.getElementById("siteInput");
const addBtn   = document.getElementById("addBtn");
const siteList = document.getElementById("siteList");
const status   = document.getElementById("status");
const countEl  = document.getElementById("count");

let sites = [];
let statusTimer = null;

function normalize(url) {
  return url
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "")
    .trim()
    .toLowerCase();
}

function showStatus(msg = "saved.") {
  status.textContent = msg;
  status.classList.add("show");
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => status.classList.remove("show"), 1800);
}

async function save() {
  await chrome.storage.local.set({ blockedSites: sites });
  await chrome.runtime.sendMessage({ type: "SITES_UPDATED" });
  showStatus("saved.");
  render();
}

function render() {
  countEl.textContent = `${sites.length} site${sites.length !== 1 ? "s" : ""} blocked`;

  if (sites.length === 0) {
    siteList.innerHTML = `<div class="empty">no sites blocked yet.<br/>add one above ↑</div>`;
    return;
  }

  siteList.innerHTML = sites.map((site, i) => `
    <div class="site-item">
      <span class="site-arrow">⇢</span>
      <span class="site-name">${site}</span>
      <button class="btn-remove" data-index="${i}" title="remove">✕</button>
    </div>
  `).join("");

  siteList.querySelectorAll(".btn-remove").forEach(btn => {
    btn.addEventListener("click", () => {
      sites.splice(parseInt(btn.dataset.index), 1);
      save();
    });
  });
}

function addSite() {
  const raw = input.value.trim();
  if (!raw) return;
  const normalized = normalize(raw);
  if (!normalized) return;
  if (sites.includes(normalized)) {
    showStatus("already blocked.");
    return;
  }
  sites.push(normalized);
  input.value = "";
  save();
}

addBtn.addEventListener("click", addSite);
input.addEventListener("keydown", e => { if (e.key === "Enter") addSite(); });

// Load on open
chrome.storage.local.get("blockedSites", data => {
  sites = data.blockedSites || [];
  render();
});
