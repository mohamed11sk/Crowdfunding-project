/**
 * Crowdfunding — Vanilla JS client for JSON Server
 * Data file: database.json (users, campaigns, pledges)
 */

// =============================================================================
// Config
// =============================================================================

const API_BASE = "http://localhost:3000";
const STORAGE_USER = "cf_current_user";

/** @param {string} path e.g. "/campaigns" or "/campaigns?foo=1" */
function api(path) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${p}`;
}

// =============================================================================
// Session (localStorage)
// =============================================================================

function getSession() {
  try {
    const raw = localStorage.getItem(STORAGE_USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSession(user) {
  localStorage.setItem(STORAGE_USER, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(STORAGE_USER);
}

function requireAuth(redirect = "login.html") {
  const user = getSession();
  if (!user) {
    window.location.href = redirect;
    return null;
  }
  return user;
}

function requireAdmin() {
  const user = requireAuth();
  if (!user) return null;
  if (user.role !== "admin") {
    showError("Access denied.");
    window.location.href = "index.html";
    return null;
  }
  return user;
}

// =============================================================================
// HTTP
// =============================================================================

async function fetchJSON(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    let detail = text;
    try {
      const j = JSON.parse(text);
      detail = j.message || JSON.stringify(j);
    } catch {
      /* ignore */
    }
    throw new Error(detail || `HTTP ${res.status}`);
  }
  if (res.status === 204) return null;
  const ct = res.headers.get("content-type");
  if (ct && ct.includes("application/json")) return res.json();
  return null;
}

// =============================================================================
// UI: loading, nav, form busy state
// =============================================================================

/** Disable submit button(s) while an async action runs */
function setFormBusy(form, busy, selector = 'button[type="submit"]') {
  if (!form) return;
  form.querySelectorAll(selector).forEach((btn) => {
    btn.disabled = busy;
    btn.setAttribute("aria-busy", busy ? "true" : "false");
  });
}

function getLoadingOverlay() {
  let el = document.getElementById("global-loading");
  if (!el) {
    el = document.createElement("div");
    el.id = "global-loading";
    el.className = "loading-overlay";
    el.innerHTML = '<div class="spinner"></div><p class="loading-text">Loading…</p>';
    document.body.appendChild(el);
  }
  return el;
}

function showLoading() {
  getLoadingOverlay().classList.add("is-visible");
}

function hideLoading() {
  getLoadingOverlay().classList.remove("is-visible");
}

function initNavAuth() {
  const user = getSession();
  document.querySelectorAll("[data-nav-guest]").forEach((el) => {
    el.classList.toggle("hidden", !!user);
  });
  document.querySelectorAll("[data-nav-user]").forEach((el) => {
    el.classList.toggle("hidden", !user);
  });
  document.querySelectorAll("[data-nav-admin]").forEach((el) => {
    el.classList.toggle("hidden", !user || user.role !== "admin");
  });

  const logoutBtn = document.getElementById("nav-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      clearSession();
      showSuccess("Signed out successfully.");
      window.location.href = "index.html";
    });
  }
}

// =============================================================================
// Formatting & HTML helpers
// =============================================================================

function formatCurrency(n) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(n));
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function percent(raised, goal) {
  const g = Number(goal) || 1;
  const r = Number(raised) || 0;
  return Math.min(100, Math.round((r / g) * 100));
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function progressHTML(raised, goal) {
  const p = percent(raised, goal);
  return `
    <div class="progress-block">
      <div class="progress-meta">
        <span><strong>${formatCurrency(raised)}</strong> raised</span>
        <span>${p}% of ${formatCurrency(goal)}</span>
      </div>
      <div class="progress-bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill" style="width:${p}%"></div>
      </div>
    </div>`;
}

/** @param {"discover"|"dashboard"} view */
function campaignCardHtml(c, view) {
  const img = escapeHtml(c.image);
  const title = escapeHtml(c.title);
  const desc = escapeHtml(c.shortDescription || "");
  const prog = progressHTML(c.raised, c.goal);
  if (view === "dashboard") {
    return `
      <article class="card">
        <div class="card-media"><img src="${img}" alt="" loading="lazy" /></div>
        <div class="card-body">
          <h3 class="card-title"><a href="campaign.html?id=${c.id}">${title}</a></h3>
          <p class="card-desc">${desc}</p>
          <span class="badge badge-${c.status}">${c.status}</span>
          ${prog}
          <a class="btn btn-secondary btn-block btn-sm" href="campaign.html?id=${c.id}">View</a>
        </div>
      </article>`;
  }
  return `
    <article class="card">
      <div class="card-media"><img src="${img}" alt="" loading="lazy" /></div>
      <div class="card-body">
        <h3 class="card-title"><a href="campaign.html?id=${c.id}">${title}</a></h3>
        <p class="card-desc">${desc}</p>
        ${prog}
        <a class="btn btn-primary btn-block" href="campaign.html?id=${c.id}">Donate</a>
      </div>
    </article>`;
}

function isBase64ImageDataUrl(s) {
  return typeof s === "string" && s.startsWith("data:image/") && s.includes(";base64,");
}

function openPaymentModal(amount, campaignTitle, onConfirm) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay is-open";
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="pay-title">
      <h3 id="pay-title">Confirm payment</h3>
      <p>You are about to pledge <strong>${formatCurrency(amount)}</strong> to <strong>${escapeHtml(
        campaignTitle
      )}</strong>. This is a demo — no real card is charged.</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="pay-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="pay-confirm">Confirm</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const close = () => {
    overlay.classList.remove("is-open");
    setTimeout(() => overlay.remove(), 250);
  };

  const confirmBtn = overlay.querySelector("#pay-confirm");
  const cancelBtn = overlay.querySelector("#pay-cancel");

  cancelBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  confirmBtn.addEventListener("click", async () => {
    const prevLabel = confirmBtn.textContent;
    confirmBtn.disabled = true;
    cancelBtn.disabled = true;
    confirmBtn.textContent = "Processing…";
    try {
      await onConfirm();
      close();
    } catch (err) {
      showError(err.message || "Payment failed.");
      confirmBtn.disabled = false;
      cancelBtn.disabled = false;
      confirmBtn.textContent = prevLabel;
    }
  });
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function currentPageFile() {
  const tail = window.location.pathname.split("/").pop();
  return tail && tail.length ? tail : "index.html";
}

// =============================================================================
// Pages
// =============================================================================

async function initHome() {
  const grid = document.getElementById("campaign-grid");
  const search = document.getElementById("campaign-search");
  if (!grid) return;

  showLoading();
  let campaigns = [];
  try {
    campaigns = await fetchJSON(api("/campaigns?status=approved&_sort=deadline&_order=asc"));
  } catch {
    hideLoading();
    showError("Could not load campaigns. Is JSON Server running on port 3000?");
    grid.innerHTML =
      '<p class="empty-state">Start the API: <code>npm run server</code> from the project folder.</p>';
    return;
  }
  hideLoading();

  function render(list) {
    if (!list.length) {
      grid.innerHTML = '<p class="empty-state">No campaigns match your search.</p>';
      return;
    }
    grid.innerHTML = list.map((c) => campaignCardHtml(c, "discover")).join("");
  }

  render(campaigns);

  if (search) {
    search.addEventListener("input", () => {
      const q = search.value.trim().toLowerCase();
      const filtered = campaigns.filter(
        (c) =>
          !q ||
          (c.title && c.title.toLowerCase().includes(q)) ||
          (c.shortDescription && c.shortDescription.toLowerCase().includes(q))
      );
      render(filtered);
    });
  }
}

async function initCampaignDetail() {
  const id = new URLSearchParams(window.location.search).get("id");
  const root = document.getElementById("campaign-detail");
  if (!root || !id) {
    if (root) root.innerHTML = '<p class="empty-state">Campaign not found.</p>';
    return;
  }

  showLoading();
  try {
    const campaign = await fetchJSON(api(`/campaigns/${id}`));
    const pledges = await fetchJSON(api(`/pledges?campaignId=${id}&_sort=createdAt&_order=desc`));
    const users = await fetchJSON(api("/users"));
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    hideLoading();

    const statusBanner = document.getElementById("campaign-status-banner");
    if (statusBanner) {
      if (campaign.status !== "approved") {
        statusBanner.classList.remove("hidden");
        statusBanner.innerHTML = `<span class="badge badge-${campaign.status}">${campaign.status}</span> This campaign is not publicly listed until approved.`;
      } else {
        statusBanner.classList.add("hidden");
      }
    }

    document.getElementById("detail-title").textContent = campaign.title;
    document.getElementById("detail-image").innerHTML = `<img src="${escapeHtml(campaign.image)}" alt="" />`;
    document.getElementById("detail-desc").innerHTML = `<div class="rich">${escapeHtml(
      campaign.description
    ).replace(/\n/g, "<br>")}</div>`;
    document.getElementById("detail-stats").innerHTML = `
      <div class="stat"><div class="stat-label">Goal</div><div class="stat-value">${formatCurrency(campaign.goal)}</div></div>
      <div class="stat"><div class="stat-label">Raised</div><div class="stat-value">${formatCurrency(campaign.raised)}</div></div>
      <div class="stat"><div class="stat-label">Deadline</div><div class="stat-value" style="font-size:1.1rem">${formatDate(
        campaign.deadline
      )}</div></div>`;
    document.getElementById("detail-progress").innerHTML = progressHTML(campaign.raised, campaign.goal);

    const listEl = document.getElementById("donations-list");
    if (pledges.length === 0) {
      listEl.innerHTML = '<li class="text-muted">No pledges yet. Be the first!</li>';
    } else {
      listEl.innerHTML = pledges
        .map((p) => {
          const u = userMap[p.userId];
          const name = u ? u.name : `User #${p.userId}`;
          return `<li>
            <div><span>${escapeHtml(name)}</span><div class="donation-meta">${formatDateTime(p.createdAt)}</div></div>
            <span class="donation-amount">${formatCurrency(p.amount)}</span>
          </li>`;
        })
        .join("");
    }

    const form = document.getElementById("donate-form");
    const amountInput = document.getElementById("donate-amount");
    const errEl = document.getElementById("donate-error");
    const user = getSession();
    const canDonate = campaign.status === "approved";

    if (!canDonate) {
      form.innerHTML = '<p class="text-muted mb-0">Donations are only accepted for approved campaigns.</p>';
    } else if (!user) {
      form.innerHTML =
        '<p class="text-muted mb-0">Please <a href="login.html">sign in</a> to make a pledge.</p>';
    } else if (user.blocked) {
      form.innerHTML = '<p class="text-muted mb-0">Your account is blocked. You cannot pledge.</p>';
    } else {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        errEl.textContent = "";
        const amount = parseFloat(amountInput.value, 10);
        if (!amount || amount < 1) {
          errEl.textContent = "Enter a valid amount (minimum $1).";
          showError("Enter a valid amount (minimum $1).");
          return;
        }

        openPaymentModal(amount, campaign.title, async () => {
          const newRaised = Number(campaign.raised) + amount;
          await fetchJSON(api("/pledges"), {
            method: "POST",
            body: JSON.stringify({
              userId: user.id,
              campaignId: Number(id),
              amount,
              createdAt: new Date().toISOString(),
            }),
          });
          await fetchJSON(api(`/campaigns/${id}`), {
            method: "PATCH",
            body: JSON.stringify({ raised: newRaised }),
          });
          campaign.raised = newRaised;
          document.getElementById("detail-progress").innerHTML = progressHTML(campaign.raised, campaign.goal);
          const statRaised = document.querySelector("#detail-stats .stat:nth-child(2) .stat-value");
          if (statRaised) statRaised.textContent = formatCurrency(campaign.raised);

          const li = document.createElement("li");
          li.innerHTML = `<div><span>${escapeHtml(user.name)}</span><div class="donation-meta">Just now</div></div>
            <span class="donation-amount">${formatCurrency(amount)}</span>`;
          if (listEl.querySelector(".text-muted")) listEl.innerHTML = "";
          listEl.insertBefore(li, listEl.firstChild);

          showSuccess("Donation successful! Thank you for your pledge.");
          amountInput.value = "";
        });
      });
    }
  } catch (e) {
    hideLoading();
    root.innerHTML = '<p class="empty-state">Campaign not found or server error.</p>';
    showError(e.message || "Error loading campaign.");
  }
}

function initAuthPage() {
  if (getSession()) {
    window.location.href = "dashboard.html";
    return;
  }

  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const formLogin = document.getElementById("form-login");
  const formRegister = document.getElementById("form-register");

  tabLogin.addEventListener("click", () => {
    tabLogin.classList.add("is-active");
    tabRegister.classList.remove("is-active");
    formLogin.classList.remove("hidden");
    formRegister.classList.add("hidden");
  });
  tabRegister.addEventListener("click", () => {
    tabRegister.classList.add("is-active");
    tabLogin.classList.remove("is-active");
    formRegister.classList.remove("hidden");
    formLogin.classList.add("hidden");
  });

  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const err = document.getElementById("login-error");
    err.textContent = "";
    if (!validateEmail(email)) {
      err.textContent = "Please enter a valid email.";
      showError("Please enter a valid email.");
      return;
    }
    if (!password) {
      err.textContent = "Password is required.";
      showError("Password is required.");
      return;
    }
    setFormBusy(formLogin, true);
    showLoading();
    try {
      const users = await fetchJSON(api(`/users?email=${encodeURIComponent(email)}`));
      const user = Array.isArray(users) ? users[0] : users;
      if (!user || user.password !== password) {
        hideLoading();
        setFormBusy(formLogin, false);
        err.textContent = "Invalid email or password.";
        showError("Invalid email or password.");
        return;
      }
      if (user.blocked) {
        hideLoading();
        setFormBusy(formLogin, false);
        err.textContent = "This account has been blocked.";
        showError("This account has been blocked.");
        return;
      }
      const { password: _, ...safe } = user;
      setSession(safe);
      hideLoading();
      setFormBusy(formLogin, false);
      showSuccess("Login successful — welcome back!");
      window.location.href = "dashboard.html";
    } catch (ex) {
      hideLoading();
      setFormBusy(formLogin, false);
      err.textContent = ex.message || "Login failed.";
      showError(ex.message || "Login failed.");
    }
  });

  formRegister.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    const err = document.getElementById("register-error");
    err.textContent = "";
    if (name.length < 2) {
      err.textContent = "Name must be at least 2 characters.";
      showError("Name must be at least 2 characters.");
      return;
    }
    if (!validateEmail(email)) {
      err.textContent = "Please enter a valid email.";
      showError("Please enter a valid email.");
      return;
    }
    if (password.length < 6) {
      err.textContent = "Password must be at least 6 characters.";
      showError("Password must be at least 6 characters.");
      return;
    }
    setFormBusy(formRegister, true);
    showLoading();
    try {
      const existing = await fetchJSON(api(`/users?email=${encodeURIComponent(email)}`));
      if (Array.isArray(existing) && existing.length > 0) {
        hideLoading();
        setFormBusy(formRegister, false);
        err.textContent = "An account with this email already exists.";
        showError("An account with this email already exists.");
        return;
      }
      const created = await fetchJSON(api("/users"), {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          password,
          role: "user",
          blocked: false,
        }),
      });
      const { password: __, ...safe } = created;
      setSession(safe);
      hideLoading();
      setFormBusy(formRegister, false);
      showSuccess("Account created — you're signed in.");
      window.location.href = "dashboard.html";
    } catch (ex) {
      hideLoading();
      setFormBusy(formRegister, false);
      err.textContent = ex.message || "Registration failed.";
      showError(ex.message || "Registration failed.");
    }
  });
}

function initDashboard() {
  const user = requireAuth();
  if (!user) return;

  const welcome = document.getElementById("dash-welcome");
  if (welcome) welcome.textContent = `Hello, ${user.name}`;

  const myCampaigns = document.getElementById("my-campaigns");
  const myDonations = document.getElementById("my-donations");

  showLoading();
  Promise.all([
    fetchJSON(api(`/campaigns?userId=${user.id}`)),
    fetchJSON(api(`/pledges?userId=${user.id}`)),
    fetchJSON(api("/campaigns")),
  ])
    .then(([campaigns, pledges, allCampaigns]) => {
      hideLoading();
      const cmap = Object.fromEntries(allCampaigns.map((c) => [c.id, c]));

      if (!campaigns.length) {
        myCampaigns.innerHTML =
          '<div class="empty-state">You have not created any campaigns yet. <a href="create.html">Create one</a>.</div>';
      } else {
        myCampaigns.innerHTML = `<div class="campaign-grid">${campaigns
          .map((c) => campaignCardHtml(c, "dashboard"))
          .join("")}</div>`;
      }

      if (!pledges.length) {
        myDonations.innerHTML = '<div class="empty-state">You have not made any pledges yet.</div>';
      } else {
        myDonations.innerHTML = `<ul class="donations-list">${pledges
          .map((p) => {
            const camp = cmap[p.campaignId];
            const title = camp ? camp.title : `Campaign #${p.campaignId}`;
            return `<li>
              <div><strong>${escapeHtml(title)}</strong><div class="donation-meta">${formatDateTime(
              p.createdAt
            )}</div></div>
              <span class="donation-amount">${formatCurrency(p.amount)}</span>
            </li>`;
          })
          .join("")}</ul>`;
      }
    })
    .catch((e) => {
      hideLoading();
      showError(e.message || "Failed to load dashboard.");
    });
}

function initCreateCampaign() {
  const user = requireAuth();
  if (!user) return;
  if (user.blocked) {
    showError("Your account is blocked.");
    window.location.href = "index.html";
    return;
  }

  const form = document.getElementById("create-form");
  const imageInput = document.getElementById("campaign-image");
  const imagePreview = document.getElementById("image-preview");
  const deadlineInput = document.getElementById("campaign-deadline");
  if (deadlineInput) deadlineInput.min = new Date().toISOString().slice(0, 10);

  let imageData = "";

  imageInput.addEventListener("change", () => {
    const file = imageInput.files && imageInput.files[0];
    if (!file) {
      imageData = "";
      imagePreview.innerHTML = "";
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showError("Image is too large. Use under 1.5MB.");
      imageInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      imageData = reader.result;
      imagePreview.innerHTML = `<img src="${imageData}" alt="Preview" style="max-height:200px;border-radius:8px;margin-top:0.5rem;" />`;
    };
    reader.readAsDataURL(file);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("campaign-title").value.trim();
    const shortDescription = document.getElementById("campaign-short").value.trim();
    const description = document.getElementById("campaign-desc").value.trim();
    const goal = parseFloat(document.getElementById("campaign-goal").value, 10);
    const deadline = document.getElementById("campaign-deadline").value;
    const err = document.getElementById("create-error");
    err.textContent = "";

    if (title.length < 3) {
      err.textContent = "Title must be at least 3 characters.";
      showError("Title must be at least 3 characters.");
      return;
    }
    if (shortDescription.length < 10) {
      err.textContent = "Short description should be at least 10 characters.";
      showError("Short description should be at least 10 characters.");
      return;
    }
    if (description.length < 20) {
      err.textContent = "Description should be at least 20 characters.";
      showError("Description should be at least 20 characters.");
      return;
    }
    if (!goal || goal < 1) {
      err.textContent = "Enter a valid goal amount.";
      showError("Enter a valid goal amount.");
      return;
    }
    if (!deadline) {
      err.textContent = "Pick a deadline.";
      showError("Pick a deadline.");
      return;
    }
    if (!imageData) {
      err.textContent = "Please upload a cover image.";
      showError("Please upload a cover image.");
      return;
    }
    if (!isBase64ImageDataUrl(imageData)) {
      err.textContent = "Cover image must be Base64 only (upload a file from your device).";
      showError("Cover image must be Base64 only (upload a file from your device).");
      return;
    }

    setFormBusy(form, true);
    showLoading();
    try {
      await fetchJSON(api("/campaigns"), {
        method: "POST",
        body: JSON.stringify({
          userId: user.id,
          title,
          shortDescription,
          description,
          goal,
          raised: 0,
          deadline,
          image: imageData,
          status: "pending",
          createdAt: new Date().toISOString(),
        }),
      });
      hideLoading();
      setFormBusy(form, false);
      showSuccess("Campaign created — submitted for review.");
      window.location.href = "dashboard.html";
    } catch (ex) {
      hideLoading();
      setFormBusy(form, false);
      err.textContent = ex.message || "Could not create campaign.";
      showError(ex.message || "Could not create campaign.");
    }
  });
}

function initAdmin() {
  if (!requireAdmin()) return;

  const usersBody = document.getElementById("admin-users-body");
  const campaignsBody = document.getElementById("admin-campaigns-body");

  async function loadUsers() {
    const users = await fetchJSON(api("/users"));
    usersBody.innerHTML = users
      .map(
        (u) => `
      <tr data-user-id="${u.id}">
        <td>${u.id}</td>
        <td>${escapeHtml(u.name)}</td>
        <td>${escapeHtml(u.email)}</td>
        <td>${u.role}</td>
        <td>${u.blocked ? '<span class="badge badge-blocked">Blocked</span>' : "—"}</td>
        <td class="table-actions">
          ${
            u.role !== "admin"
              ? u.blocked
                ? `<button type="button" class="btn btn-secondary btn-sm" data-unblock="${u.id}">Unblock</button>`
                : `<button type="button" class="btn btn-danger btn-sm" data-block="${u.id}">Block</button>`
              : "—"
          }
        </td>
      </tr>`
      )
      .join("");

    usersBody.querySelectorAll("[data-block]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uid = Number(btn.getAttribute("data-block"));
        btn.disabled = true;
        showLoading();
        try {
          await fetchJSON(api(`/users/${uid}`), {
            method: "PATCH",
            body: JSON.stringify({ blocked: true }),
          });
          showSuccess("User blocked.");
          await loadUsers();
        } catch (e) {
          showError(e.message);
        } finally {
          hideLoading();
          btn.disabled = false;
        }
      });
    });

    usersBody.querySelectorAll("[data-unblock]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uid = Number(btn.getAttribute("data-unblock"));
        btn.disabled = true;
        showLoading();
        try {
          await fetchJSON(api(`/users/${uid}`), {
            method: "PATCH",
            body: JSON.stringify({ blocked: false }),
          });
          showSuccess("User unblocked.");
          await loadUsers();
        } catch (e) {
          showError(e.message);
        } finally {
          hideLoading();
          btn.disabled = false;
        }
      });
    });
  }

  async function loadCampaigns() {
    const campaigns = await fetchJSON(api("/campaigns"));
    const users = await fetchJSON(api("/users"));
    const umap = Object.fromEntries(users.map((u) => [u.id, u.name]));

    campaignsBody.innerHTML = campaigns
      .map(
        (c) => `
      <tr data-campaign-id="${c.id}">
        <td>${c.id}</td>
        <td>${escapeHtml(c.title)}</td>
        <td>${escapeHtml(umap[c.userId] || "—")}</td>
        <td>${formatCurrency(c.goal)}</td>
        <td><span class="badge badge-${c.status}">${c.status}</span></td>
        <td>${formatDate(c.deadline)}</td>
        <td class="table-actions">
          ${
            c.status === "pending"
              ? `<button type="button" class="btn btn-primary btn-sm" data-approve="${c.id}">Approve</button>
                 <button type="button" class="btn btn-secondary btn-sm" data-reject="${c.id}">Reject</button>`
              : ""
          }
          <button type="button" class="btn btn-danger btn-sm" data-delete="${c.id}">Delete</button>
        </td>
      </tr>`
      )
      .join("");

    campaignsBody.querySelectorAll("[data-approve]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const cid = Number(btn.getAttribute("data-approve"));
        btn.disabled = true;
        showLoading();
        try {
          await fetchJSON(api(`/campaigns/${cid}`), {
            method: "PATCH",
            body: JSON.stringify({ status: "approved" }),
          });
          showSuccess("Campaign approved.");
          await loadCampaigns();
        } catch (e) {
          showError(e.message);
        } finally {
          hideLoading();
          btn.disabled = false;
        }
      });
    });

    campaignsBody.querySelectorAll("[data-reject]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const cid = Number(btn.getAttribute("data-reject"));
        btn.disabled = true;
        showLoading();
        try {
          await fetchJSON(api(`/campaigns/${cid}`), {
            method: "PATCH",
            body: JSON.stringify({ status: "rejected" }),
          });
          showSuccess("Campaign rejected.");
          await loadCampaigns();
        } catch (e) {
          showError(e.message);
        } finally {
          hideLoading();
          btn.disabled = false;
        }
      });
    });

    campaignsBody.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = Number(btn.getAttribute("data-delete"));
        btn.disabled = true;
        confirmDelete(
          async () => {
            const pledges = await fetchJSON(api(`/pledges?campaignId=${cid}`));
            await Promise.all(pledges.map((p) => fetchJSON(api(`/pledges/${p.id}`), { method: "DELETE" })));
            await fetchJSON(api(`/campaigns/${cid}`), { method: "DELETE" });
            await loadCampaigns();
          },
          { successMessage: "Campaign deleted." }
        ).finally(() => {
          btn.disabled = false;
        });
      });
    });
  }

  showLoading();
  Promise.all([loadUsers(), loadCampaigns()])
    .catch((e) => {
      showError(e.message || "Admin load failed.");
    })
    .finally(() => hideLoading());
}

// =============================================================================
// Boot
// =============================================================================

const PAGE_HANDLERS = {
  "index.html": initHome,
  "": initHome,
  campaign: initCampaignDetail,
  login: initAuthPage,
  dashboard: initDashboard,
  create: initCreateCampaign,
  admin: initAdmin,
};

document.addEventListener("DOMContentLoaded", () => {
  initNavAuth();

  let name = currentPageFile();
  if (name === "") name = "index.html";

  let handler = PAGE_HANDLERS[name];
  if (!handler && name.endsWith(".html")) {
    handler = PAGE_HANDLERS[name.replace(".html", "")];
  }
  if (handler) handler();
});
