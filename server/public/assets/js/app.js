import { bindProductCards, closeModal, escapeHtml, navigate, parseHash, refreshCartCount, restoreSession, setApp, updateAuthUI, updateCartBadge } from "./core.js";
import { renderHome } from "./pages/home.js";
import { renderShop } from "./pages/shop.js";
import { renderProduct } from "./pages/product.js";
import { renderCart } from "./pages/cart.js";
import { renderAuth } from "./pages/auth.js";
import { renderAccount } from "./pages/account.js";
import { renderCheckout } from "./pages/checkout.js";
import { renderPayment } from "./pages/payment.js";
import { renderOrderDetail, renderOrders } from "./pages/orders.js";
import { renderAdmin } from "./pages/admin.js";

const routes = [
  { pattern: /^\/$/, handler: renderHome, nav: "home" },
  { pattern: /^\/shop$/, handler: renderShop, nav: "shop" },
  { pattern: /^\/product\/([^/]+)$/, handler: (match) => renderProduct(decodeURIComponent(match[1])), nav: "shop" },
  { pattern: /^\/cart$/, handler: renderCart, nav: "shop" },
  { pattern: /^\/login$/, handler: () => renderAuth("login") },
  { pattern: /^\/register$/, handler: () => renderAuth("register") },
  { pattern: /^\/account$/, handler: renderAccount },
  { pattern: /^\/checkout$/, handler: renderCheckout },
  { pattern: /^\/payment\/([^/]+)$/, handler: (match) => renderPayment(decodeURIComponent(match[1])) },
  { pattern: /^\/orders$/, handler: renderOrders },
  { pattern: /^\/orders\/(\d+)$/, handler: (match) => renderOrderDetail(Number(match[1])) },
  { pattern: /^\/admin$/, handler: renderAdmin },
];

const notFound = () => {
  setApp(`
    <section class="section">
      <div class="container empty-state">
        <h1 style="font-size:64px;letter-spacing:-.06em;margin:0">404</h1>
        <h3>Halaman tidak ditemukan</h3>
        <p>Langkahmu melenceng sedikit. Yuk kembali ke jalur yang benar.</p>
        <a class="btn btn--primary" href="#/">Kembali ke Home</a>
      </div>
    </section>`);
};

const setActiveNav = (path, query) => {
  let active = "shop";
  if (path === "/") active = "home";
  else if (query.badge === "new") active = "new";
  else if (query.badge === "sale") active = "sale";
  else if (query.sort === "best") active = "best";

  document.querySelectorAll("[data-nav]").forEach((link) => {
    link.classList.toggle("is-active", link.dataset.nav === active);
  });
};

const renderRoute = async () => {
  const { path, query } = parseHash();
  closeModal();
  if (window.runstorePaymentTimer && !path.startsWith("/payment/")) {
    clearInterval(window.runstorePaymentTimer);
    window.runstorePaymentTimer = null;
  }
  setActiveNav(path, query);

  const route = routes.find((item) => item.pattern.test(path));
  if (!route) {
    notFound();
    return;
  }

  try {
    await route.handler(path.match(route.pattern));
    bindProductCards();
  } catch (error) {
    setApp(`
      <section class="section">
        <div class="container empty-state">
          <h3>Terjadi kesalahan</h3>
          <p>${escapeHtml(error.message)}</p>
          <button class="btn btn--primary" onclick="location.reload()">Muat Ulang</button>
        </div>
      </section>`);
  }
};

const initHeader = () => {
  const header = document.getElementById("site-header");
  const searchToggle = document.getElementById("search-toggle");
  const searchPanel = document.getElementById("global-search");
  const searchInput = document.getElementById("global-search-input");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");

  window.addEventListener("scroll", () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 10);
  });

  searchToggle?.addEventListener("click", () => {
    const open = searchPanel.classList.toggle("is-open");
    if (open) searchInput.focus();
  });

  document.getElementById("global-search")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = searchInput.value.trim();
    navigate(`/shop${value ? `?search=${encodeURIComponent(value)}` : ""}`);
    searchPanel.classList.remove("is-open");
    searchInput.blur();
  });

  menuToggle?.addEventListener("click", () => {
    const open = mobileNav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  mobileNav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav.classList.remove("is-open");
      menuToggle?.setAttribute("aria-expanded", "false");
    });
  });

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
};

const start = async () => {
  initHeader();
  updateAuthUI();
  updateCartBadge();
  await restoreSession();
  await refreshCartCount();
  await renderRoute();
};

window.addEventListener("hashchange", renderRoute);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
