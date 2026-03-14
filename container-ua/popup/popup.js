// ─── State ─────────────────────────────────────────────────
let rules = {}; // { "firefox-container-1": "Mozilla/..." }

// ─── DOM Refs ───────────────────────────────────────────────
const containerIdInput = document.getElementById("containerIdInput");
const uaInput          = document.getElementById("uaInput");
const addBtn           = document.getElementById("addBtn");
const rulesList        = document.getElementById("rulesList");
const rulesCount       = document.getElementById("rulesCount");
const toast            = document.getElementById("toast");
const presetTags       = document.querySelectorAll(".preset-tag");

// ─── Storage ────────────────────────────────────────────────
const loadRules = async () => {
  const result = await browser.storage.local.get("containerUAMap");
  rules = result.containerUAMap || {};
  renderRules();
};

const saveRules = async () => {
  await browser.storage.local.set({ containerUAMap: rules });
};

// ─── Toast ──────────────────────────────────────────────────
let toastTimer = null;

const showToast = (msg, type = "success") => {
  toast.textContent = msg;
  toast.className = `toast toast--${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2000);
};

// ─── Render ─────────────────────────────────────────────────
const renderRules = () => {
  const entries = Object.entries(rules);
  rulesCount.textContent = entries.length;

  if (entries.length === 0) {
    rulesList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3" y="3" width="7" height="7" rx="1.5"/>
          <rect x="14" y="3" width="7" height="7" rx="1.5"/>
          <rect x="3" y="14" width="7" height="7" rx="1.5"/>
          <rect x="14" y="14" width="7" height="7" rx="1.5"/>
        </svg>
        <p>No rules yet.<br/>Add a container above.</p>
      </div>`;
    return;
  }

  rulesList.innerHTML = entries
    .sort(([a], [b]) => {
      const numA = parseInt(a.replace("firefox-container-", ""), 10);
      const numB = parseInt(b.replace("firefox-container-", ""), 10);
      return numA - numB;
    })
    .map(([containerId, ua]) => {
      const shortId = containerId.replace("firefox-container-", "");
      const truncated = ua.length > 52 ? ua.slice(0, 52) + "…" : ua;
      return `
        <div class="rule-item" data-id="${escapeHtml(containerId)}">
          <span class="rule-container-id">#${escapeHtml(shortId)}</span>
          <div class="rule-body">
            <div class="rule-ua" title="${escapeHtml(ua)}">${escapeHtml(truncated)}</div>
          </div>
          <button class="rule-delete" data-id="${escapeHtml(containerId)}" title="Remove rule">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/>
              <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
            </svg>
          </button>
        </div>`;
    })
    .join("");

  // Bind delete buttons
  rulesList.querySelectorAll(".rule-delete").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      deleteRule(id);
    });
  });
};

// ─── Add Rule ───────────────────────────────────────────────
const addRule = async () => {
  const idRaw = containerIdInput.value.trim();
  const ua    = uaInput.value.trim();

  if (!idRaw || isNaN(parseInt(idRaw, 10)) || parseInt(idRaw, 10) < 1) {
    showToast("Enter a valid container number", "error");
    containerIdInput.focus();
    return;
  }

  if (!ua) {
    showToast("Enter a User-Agent string", "error");
    uaInput.focus();
    return;
  }

  const containerId = `firefox-container-${parseInt(idRaw, 10)}`;
  const isUpdate = !!rules[containerId];

  rules[containerId] = ua;
  await saveRules();
  renderRules();

  containerIdInput.value = "";
  uaInput.value = "";
  containerIdInput.focus();

  showToast(isUpdate ? `Updated #${idRaw}` : `Added #${idRaw}`, "success");
};

// ─── Delete Rule ─────────────────────────────────────────────
const deleteRule = async (containerId) => {
  const shortId = containerId.replace("firefox-container-", "");
  delete rules[containerId];
  await saveRules();
  renderRules();
  showToast(`Removed #${shortId}`, "success");
};

// ─── Helpers ─────────────────────────────────────────────────
const escapeHtml = (str) =>
  str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");

// ─── Events ──────────────────────────────────────────────────
addBtn.addEventListener("click", addRule);

containerIdInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") uaInput.focus();
});

uaInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    addRule();
  }
});

presetTags.forEach((tag) => {
  tag.addEventListener("click", () => {
    uaInput.value = tag.dataset.ua;
    uaInput.focus();
  });
});

// ─── Init ────────────────────────────────────────────────────
loadRules();
