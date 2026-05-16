/**
 * DACVS — Shared Utilities
 */

// ─── Toast Notifications ──────────────────────────────────────────────────────

function showToast(message, type = "info", duration = 4000) {
  const container = document.getElementById("toast-container") || createToastContainer();
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  const icons = { success: "✓", error: "✕", warning: "⚠", info: "ℹ" };
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span class="toast-msg">${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">×</button>
  `;

  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

function createToastContainer() {
  const div = document.createElement("div");
  div.id = "toast-container";
  document.body.appendChild(div);
  return div;
}

// ─── Loading Overlay ──────────────────────────────────────────────────────────

function showLoading(message = "Processing...") {
  let overlay = document.getElementById("loading-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "loading-overlay";
    overlay.innerHTML = `
      <div class="loading-box">
        <div class="loading-spinner"></div>
        <p class="loading-msg">${message}</p>
      </div>
    `;
    document.body.appendChild(overlay);
  } else {
    overlay.querySelector(".loading-msg").textContent = message;
  }
  overlay.style.display = "flex";
}

function hideLoading() {
  const overlay = document.getElementById("loading-overlay");
  if (overlay) overlay.style.display = "none";
}

// ─── Modal ────────────────────────────────────────────────────────────────────

function showModal(title, bodyHTML, onConfirm = null) {
  let modal = document.getElementById("dacvs-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "dacvs-modal";
    modal.className = "modal-overlay";
    modal.innerHTML = `
      <div class="modal-box">
        <div class="modal-header">
          <h3 class="modal-title"></h3>
          <button class="modal-close" onclick="closeModal()">×</button>
        </div>
        <div class="modal-body"></div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
          <button class="btn btn-danger" id="modal-confirm-btn" style="display:none">Confirm</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  modal.querySelector(".modal-title").textContent = title;
  modal.querySelector(".modal-body").innerHTML = bodyHTML;

  const confirmBtn = modal.querySelector("#modal-confirm-btn");
  if (onConfirm) {
    confirmBtn.style.display = "";
    confirmBtn.onclick = () => { closeModal(); onConfirm(); };
  } else {
    confirmBtn.style.display = "none";
  }

  modal.classList.add("show");
}

function closeModal() {
  const modal = document.getElementById("dacvs-modal");
  if (modal) modal.classList.remove("show");
}

// ─── Clipboard ────────────────────────────────────────────────────────────────

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied to clipboard!", "success", 2000);
  } catch {
    showToast("Failed to copy", "error");
  }
}

// ─── Formatters ───────────────────────────────────────────────────────────────

function shortAddr(addr) {
  if (!addr) return "";
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

function formatTimestamp(ts) {
  if (!ts) return "N/A";
  const n = Number(ts);
  if (n === 0) return "N/A";
  return new Date(n * 1000).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric"
  });
}

function formatTimeAgo(ts) {
  const n = Number(ts);
  const now = Math.floor(Date.now() / 1000);
  const diff = now - n;
  if (diff < 60) return "just now";
  if (diff < 3600) return Math.floor(diff / 60) + " min ago";
  if (diff < 86400) return Math.floor(diff / 3600) + " hr ago";
  return Math.floor(diff / 86400) + " days ago";
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function statusBadge(isRevoked) {
  if (isRevoked) return `<span class="badge badge-revoked">Revoked</span>`;
  return `<span class="badge badge-valid">Valid</span>`;
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function emptyState(icon, title, subtitle = "") {
  return `
    <div class="empty-state">
      <div class="empty-icon">${icon}</div>
      <h3>${title}</h3>
      ${subtitle ? `<p>${subtitle}</p>` : ""}
    </div>
  `;
}

// ─── Local Storage Helpers ────────────────────────────────────────────────────

const store = {
  get: (key) => { try { return JSON.parse(localStorage.getItem("dacvs_" + key)); } catch { return null; } },
  set: (key, val) => localStorage.setItem("dacvs_" + key, JSON.stringify(val)),
  del: (key) => localStorage.removeItem("dacvs_" + key),
};

// ─── Wallet Connection Helper ─────────────────────────────────────────────────

async function connectWalletAndRedirect(expectedRole) {
  try {
    showLoading("Connecting MetaMask...");
    const { address, role } = await dacvsWeb3.connect();
    hideLoading();

    // If on landing page, redirect based on role
    if (expectedRole && role !== expectedRole) {
      showToast(
        `Your wallet is registered as "${role}". Redirecting to the correct dashboard.`,
        "warning", 5000
      );
      setTimeout(() => redirectToRole(role), 2000);
      return null;
    }
    return { address, role };
  } catch (err) {
    hideLoading();
    showToast(err.message, "error", 6000);
    return null;
  }
}

function redirectToRole(role) {
  const routes = {
    admin: "../admin/dashboard.html",
    university: "../university/dashboard.html",
    student: "../student/dashboard.html",
  };
  const dest = routes[role] || "../student/dashboard.html";

  // Handle relative paths from index
  if (window.location.pathname.endsWith("index.html") || window.location.pathname === "/") {
    const base = {
      admin: "admin/dashboard.html",
      university: "university/dashboard.html",
      student: "student/dashboard.html",
    };
    window.location.href = base[role] || "student/dashboard.html";
  } else {
    window.location.href = dest;
  }
}

// ─── Render wallet info in header ─────────────────────────────────────────────

function renderWalletBadge(address, role) {
  const el = document.getElementById("wallet-badge");
  if (!el) return;
  const roleColors = { admin: "#f59e0b", university: "#6366f1", student: "#10b981" };
  const color = roleColors[role] || "#6366f1";
  const netName = dacvsWeb3.networkName || "Disconnected";
  el.innerHTML = `
    <div class="wallet-info" style="border-color:${color}22; background:${color}11">
      <span class="wallet-dot" style="background:${color}"></span>
      <div style="display:flex; flex-direction:column">
        <span class="wallet-role" style="color:${color}">${role.charAt(0).toUpperCase() + role.slice(1)}</span>
        <span style="font-size:0.65rem; color:var(--text-4)">${netName}</span>
      </div>
      <span class="wallet-addr" onclick="copyToClipboard('${address}')" title="${address}">${shortAddr(address)}</span>
    </div>
  `;
}

// ─── Error Handler ────────────────────────────────────────────────────────────

function handleContractError(err) {
  console.error(err);
  if (err.code === "ACTION_REJECTED" || err.code === 4001) {
    showToast("Transaction rejected by user.", "warning");
  } else if (err.reason) {
    showToast(err.reason, "error", 6000);
  } else if (err.message) {
    const msg = err.message.length > 120 ? err.message.slice(0, 120) + "..." : err.message;
    showToast(msg, "error", 6000);
  } else {
    showToast("An unknown error occurred.", "error");
  }
}

// ─── Debounce ─────────────────────────────────────────────────────────────────

function debounce(fn, delay) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}
