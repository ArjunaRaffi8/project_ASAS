import { api, debounce, escapeHtml, parseHash, productCard, setApp, skeletonGrid, toast } from "../core.js";

const SORTS = [
  ["newest", "Terbaru"],
  ["price_asc", "Harga Termurah"],
  ["price_desc", "Harga Termahal"],
  ["best", "Terlaris"],
  ["name_asc", "Nama A-Z"],
];

const buildQueryString = (query) => {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "1") {
      params.set(key, String(value));
    }
  });
  return params.toString();
};

const syncUrl = (query) => {
  const qs = buildQueryString(query);
  history.replaceState(null, "", `#/shop${qs ? `?${qs}` : ""}`);
};

export const renderShop = async () => {
  let query = { ...parseHash().query };
  query.page = query.page || "1";

  setApp(`
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="#/">Home</a><span>/</span><span>Shop</span></div>
        <h1>Run Ready.</h1>
        <p>Temukan semua perlengkapan lari dalam satu tempat. Filter berdasarkan kategori dan budget, lalu pilih yang paling pas untuk langkahmu.</p>
      </div>
    </section>

    <div class="container shop-layout">
      <aside class="filter-panel">
        <h3>Filter Produk</h3>
        <div class="filter-group">
          <h4>Cari</h4>
          <div class="field">
            <input type="search" id="shop-search" placeholder="Nama produk..." value="${escapeHtml(query.search || "")}" />
          </div>
        </div>
        <div class="filter-group">
          <h4>Kategori</h4>
          <div class="filter-list" id="shop-categories">
            <span class="toolbar__count">Memuat kategori...</span>
          </div>
        </div>
        <div class="filter-group">
          <h4>Rentang Harga</h4>
          <div class="price-inputs">
            <div class="field">
              <span>Min (Rp)</span>
              <input type="number" min="0" id="shop-min" placeholder="0" value="${escapeHtml(query.minPrice || "")}" />
            </div>
            <div class="field">
              <span>Maks (Rp)</span>
              <input type="number" min="0" id="shop-max" placeholder="5000000" value="${escapeHtml(query.maxPrice || "")}" />
            </div>
          </div>
          <button type="button" class="btn btn--outline-dark btn--block btn--sm" id="apply-price" style="margin-top:12px">Terapkan Harga</button>
        </div>
        <div class="filter-group">
          <h4>Penawaran</h4>
          <label class="check-row"><input type="checkbox" id="shop-sale" ${query.badge === "sale" ? "checked" : ""} /><span>Hanya yang diskon</span></label>
          <label class="check-row"><input type="checkbox" id="shop-new" ${query.badge === "new" ? "checked" : ""} /><span>Produk baru</span></label>
        </div>
        <button type="button" class="btn btn--dark btn--block btn--sm" id="reset-filter">Reset Semua</button>
      </aside>

      <section>
        <div class="toolbar">
          <div class="toolbar__count" id="shop-count">Memuat produk...</div>
          <div class="toolbar__sort">
            <label for="shop-sort">Urutkan</label>
            <select id="shop-sort">
              ${SORTS.map(
                ([value, label]) =>
                  `<option value="${value}" ${query.sort === value ? "selected" : ""}>${label}</option>`,
              ).join("")}
            </select>
          </div>
        </div>
        <div class="active-filters" id="shop-active"></div>
        <div class="product-grid" id="shop-results">${skeletonGrid(8)}</div>
        <div class="pagination" id="shop-pagination"></div>
      </section>
    </div>
  `);

  const searchInput = document.getElementById("shop-search");
  const sortSelect = document.getElementById("shop-sort");

  const renderActiveFilters = () => {
    const chips = [];
    if (query.search) chips.push(["search", `Cari: ${query.search}`]);
    if (query.category) chips.push(["category", `Kategori: ${query.category}`]);
    if (query.minPrice) chips.push(["minPrice", `Min: ${query.minPrice}`]);
    if (query.maxPrice) chips.push(["maxPrice", `Maks: ${query.maxPrice}`]);
    if (query.badge) chips.push(["badge", `Label: ${query.badge}`]);
    document.getElementById("shop-active").innerHTML = chips
      .map(
        ([key, label]) =>
          `<span class="chip">${escapeHtml(label)}<button type="button" data-remove-filter="${key}" aria-label="Hapus filter">&times;</button></span>`,
      )
      .join("");

    document.querySelectorAll("[data-remove-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.removeFilter;
        delete query[key];
        query.page = "1";
        if (key === "search") searchInput.value = "";
        if (key === "minPrice") document.getElementById("shop-min").value = "";
        if (key === "maxPrice") document.getElementById("shop-max").value = "";
        if (key === "badge") {
          document.getElementById("shop-sale").checked = false;
          document.getElementById("shop-new").checked = false;
        }
        syncUrl(query);
        loadProducts();
        loadCategories();
      });
    });
  };

  const loadCategories = async () => {
    try {
      const { data } = await api("/categories");
      document.getElementById("shop-categories").innerHTML = data
        .map(
          (category) => `
          <label class="check-row">
            <input type="radio" name="shop-category" value="${escapeHtml(category.slug)}" ${query.category === category.slug ? "checked" : ""} />
            <span>${escapeHtml(category.name)}</span>
            <span>${category.productCount}</span>
          </label>`,
        )
        .join("");

      document.querySelectorAll('input[name="shop-category"]').forEach((input) => {
        input.addEventListener("change", () => {
          if (query.category === input.value) {
            delete query.category;
            input.checked = false;
          } else {
            query.category = input.value;
          }
          query.page = "1";
          syncUrl(query);
          renderActiveFilters();
          loadProducts();
        });
      });
    } catch (error) {
      document.getElementById("shop-categories").innerHTML =
        `<span class="toolbar__count">${escapeHtml(error.message)}</span>`;
    }
  };

  const loadProducts = async () => {
    const results = document.getElementById("shop-results");
    results.innerHTML = skeletonGrid(8);
    try {
      const { data } = await api(`/products?${buildQueryString({ ...query, limit: "12" })}`);
      const { items, meta } = data;

      document.getElementById("shop-count").innerHTML = `Menampilkan <b>${items.length}</b> dari <b>${meta.total}</b> produk`;
      results.innerHTML = items.length
        ? items.map(productCard).join("")
        : `<div class="empty-state"><h3>Produk tidak ditemukan</h3><p>Coba ubah kata kunci atau filter yang kamu gunakan.</p><button type="button" class="btn btn--primary" id="empty-reset">Reset Filter</button></div>`;

      document.getElementById("empty-reset")?.addEventListener("click", () => {
        query = {};
        query.page = "1";
        searchInput.value = "";
        document.getElementById("shop-min").value = "";
        document.getElementById("shop-max").value = "";
        document.getElementById("shop-sale").checked = false;
        document.getElementById("shop-new").checked = false;
        sortSelect.value = "newest";
        syncUrl(query);
        renderActiveFilters();
        loadCategories();
        loadProducts();
      });

      const totalPages = meta.totalPages;
      const current = meta.page;
      const pagination = document.getElementById("shop-pagination");
      if (totalPages > 1) {
        const pages = [];
        for (let i = 1; i <= totalPages; i += 1) {
          if (i === 1 || i === totalPages || Math.abs(i - current) <= 1) {
            pages.push(
              `<button type="button" data-page="${i}" class="${i === current ? "is-active" : ""}">${i}</button>`,
            );
          } else if (pages[pages.length - 1] !== "<span>...</span>") {
            pages.push("<span>...</span>");
          }
        }
        pagination.innerHTML = `
          <button type="button" data-page="${current - 1}" ${current === 1 ? "disabled" : ""}>&larr;</button>
          ${pages.join("")}
          <button type="button" data-page="${current + 1}" ${current === totalPages ? "disabled" : ""}>&rarr;</button>`;
        pagination.querySelectorAll("[data-page]").forEach((button) => {
          button.addEventListener("click", () => {
            query.page = button.dataset.page;
            syncUrl(query);
            loadProducts();
          });
        });
      } else {
        pagination.innerHTML = "";
      }
      renderActiveFilters();
    } catch (error) {
      results.innerHTML = `<div class="empty-state"><h3>Gagal memuat produk</h3><p>${escapeHtml(error.message)}</p></div>`;
    }
  };

  searchInput.addEventListener(
    "input",
    debounce((event) => {
      query.search = event.target.value.trim();
      query.page = "1";
      syncUrl(query);
      loadProducts();
    }, 350),
  );

  sortSelect.addEventListener("change", () => {
    query.sort = sortSelect.value;
    query.page = "1";
    syncUrl(query);
    loadProducts();
  });

  document.getElementById("apply-price").addEventListener("click", () => {
    const min = document.getElementById("shop-min").value;
    const max = document.getElementById("shop-max").value;
    if (min) query.minPrice = min;
    else delete query.minPrice;
    if (max) query.maxPrice = max;
    else delete query.maxPrice;
    query.page = "1";
    syncUrl(query);
    renderActiveFilters();
    loadProducts();
  });

  document.getElementById("shop-sale").addEventListener("change", (event) => {
    document.getElementById("shop-new").checked = false;
    if (event.target.checked) query.badge = "sale";
    else delete query.badge;
    query.page = "1";
    syncUrl(query);
    renderActiveFilters();
    loadProducts();
  });

  document.getElementById("shop-new").addEventListener("change", (event) => {
    document.getElementById("shop-sale").checked = false;
    if (event.target.checked) query.badge = "new";
    else delete query.badge;
    query.page = "1";
    syncUrl(query);
    renderActiveFilters();
    loadProducts();
  });

  document.getElementById("reset-filter").addEventListener("click", () => {
    toast("Filter dikembalikan ke awal");
    navigateReset();
  });

  const navigateReset = () => {
    query = { page: "1" };
    searchInput.value = "";
    document.getElementById("shop-min").value = "";
    document.getElementById("shop-max").value = "";
    document.getElementById("shop-sale").checked = false;
    document.getElementById("shop-new").checked = false;
    sortSelect.value = "newest";
    syncUrl(query);
    renderActiveFilters();
    loadCategories();
    loadProducts();
  };

  await Promise.all([loadCategories(), loadProducts()]);
};
