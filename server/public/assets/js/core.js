const TOKEN_KEY = "runstore_token";
const USER_KEY = "runstore_user";

export const state = {
  user: null,
  cartCount: 0,
};

export const api = async (path, options = {}) => {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = { ...(options.headers || {}) };

  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    body: options.body && typeof options.body !== "string" ? JSON.stringify(options.body) : options.body,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth/")) {
      clearSession();
    }
    throw new Error(payload.message || `Request failed (${response.status})`);
  }
  return payload;
};

export const setSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  state.user = user;
  updateAuthUI();
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  state.user = null;
  state.cartCount = 0;
  updateAuthUI();
  updateCartBadge();
};

export const restoreSession = async () => {
  const token = localStorage.getItem(TOKEN_KEY);
  const cached = localStorage.getItem(USER_KEY);
  if (cached) {
    try {
      state.user = JSON.parse(cached);
    } catch {
      localStorage.removeItem(USER_KEY);
    }
  }
  if (!token) {
    updateAuthUI();
    return;
  }
  try {
    const { data } = await api("/auth/profile");
    state.user = data;
    localStorage.setItem(USER_KEY, JSON.stringify(data));
  } catch {
    clearSession();
  }
  updateAuthUI();
};

export const isAuthenticated = () => Boolean(localStorage.getItem(TOKEN_KEY));

export const updateAuthUI = () => {
  const button = document.getElementById("auth-button");
  if (button) {
    button.textContent = state.user ? (state.user.role === "admin" ? "Dashboard" : "Akun Saya") : "Masuk";
    button.onclick = () => {
      navigate(state.user ? (state.user.role === "admin" ? "/admin" : "/account") : "/login");
    };
  }
  document.querySelectorAll("[data-admin-link]").forEach((link) => {
    link.hidden = state.user?.role !== "admin";
  });
};

export const updateCartBadge = () => {
  const badge = document.getElementById("cart-badge");
  if (badge) badge.textContent = String(state.cartCount);
};

export const applyCart = (data) => {
  state.cartCount = data?.summary?.itemCount || 0;
  updateCartBadge();
  return data;
};

export const refreshCartCount = async () => {
  if (!isAuthenticated()) return;
  try {
    const { data } = await api("/cart");
    applyCart(data);
  } catch {
    state.cartCount = 0;
    updateCartBadge();
  }
};

export const navigate = (path) => {
  const target = path.startsWith("#") ? path : `#${path}`;
  if (location.hash === target) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    return;
  }
  location.hash = target;
};

export const parseHash = () => {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [pathPart, queryPart = ""] = raw.split("?");
  const query = Object.fromEntries(new URLSearchParams(queryPart));
  return { path: pathPart || "/", query, raw };
};

export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const money = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const formatDate = (value) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

export const debounce = (fn, delay = 300) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};

export const toast = (message, type = "success") => {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const item = document.createElement("div");
  item.className = `toast toast--${type}`;
  item.textContent = message;
  root.appendChild(item);
  setTimeout(() => item.remove(), 3600);
};

export const openModal = (html) => {
  const root = document.getElementById("modal-root");
  if (!root) return;
  root.innerHTML = `<div class="modal-backdrop"><div class="modal">${html}</div></div>`;
  document.body.classList.add("is-locked");
  root.querySelector(".modal-backdrop")?.addEventListener("click", (event) => {
    if (event.target.classList.contains("modal-backdrop")) closeModal();
  });
  root.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeModal));
};

export const closeModal = () => {
  const root = document.getElementById("modal-root");
  if (root) root.innerHTML = "";
  document.body.classList.remove("is-locked");
};

export const setApp = (html) => {
  const app = document.getElementById("app");
  if (!app) return;
  app.innerHTML = html;
  window.scrollTo({ top: 0, behavior: "instant" });
};

export const productCard = (product) => {
  const badgeLabel = { new: "New", best: "Best Seller", sale: "Sale" }[product.badge];
  const sold = product.soldCount ? `Terjual ${product.soldCount}` : "Ready to ship";
  return `
    <article class="product-card" data-product-id="${product.id}">
      <a class="product-card__media" href="#/product/${escapeHtml(product.slug)}" aria-label="Lihat ${escapeHtml(product.name)}">
        <img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}" loading="lazy" />
        ${badgeLabel ? `<span class="product-card__badge product-card__badge--${product.badge}">${badgeLabel}</span>` : ""}
        ${product.stock <= 0 ? '<span class="out-of-stock">Habis</span>' : ""}
      </a>
      <div class="product-card__body">
        <div class="product-card__category">${escapeHtml(product.category?.name || "Running Gear")}</div>
        <a class="product-card__title" href="#/product/${escapeHtml(product.slug)}">${escapeHtml(product.name)}</a>
        <div class="product-card__price">
          <strong>${money(product.price)}</strong>
          ${product.compareAtPrice && product.compareAtPrice > product.price ? `<s>${money(product.compareAtPrice)}</s>` : ""}
        </div>
        <div class="product-card__foot">
          <span>${sold}</span>
          <b>${product.stock} pcs</b>
        </div>
      </div>
    </article>`;
};

export const skeletonGrid = (count = 8) =>
  Array.from({ length: count })
    .map(
      () => `
      <div class="skeleton">
        <div class="skeleton__media"></div>
        <div class="skeleton__body">
          <div class="skeleton__line"></div>
          <div class="skeleton__line" style="width:70%"></div>
          <div class="skeleton__line"></div>
        </div>
      </div>`,
    )
    .join("");

export const bindProductCards = () => {
  document.querySelectorAll("[data-add-to-cart]").forEach((button) => {
    if (button.dataset.bound) return;
    button.dataset.bound = "1";
    button.addEventListener("click", async () => {
      const { addToCart } = await import("./cart-actions.js");
      await addToCart(Number(button.dataset.addToCart), button.dataset.size || "", Number(button.dataset.quantity || 1));
    });
  });
};
