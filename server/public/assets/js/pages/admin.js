import {
  api,
  closeModal,
  escapeHtml,
  formatDate,
  isAuthenticated,
  money,
  openModal,
  setApp,
  state,
  toast,
} from "../core.js";

const TABS = [
  ["overview", "Ringkasan"],
  ["products", "Produk"],
  ["categories", "Kategori"],
  ["stock", "Stok"],
  ["orders", "Pesanan"],
];

const ORDER_STATUSES = ["pending", "processing", "shipped", "completed", "cancelled"];

const statusBadge = (value) =>
  `<span class="status-badge status--${escapeHtml(value)}">${escapeHtml(value)}</span>`;

export const renderAdmin = async () => {
  if (!isAuthenticated() || state.user?.role !== "admin") {
    setApp(`
      <section class="section">
        <div class="container empty-state">
          <h3>Akses admin diperlukan</h3>
          <p>Halaman ini hanya tersedia untuk akun administrator.</p>
          <a class="btn btn--primary" href="#/">Kembali ke Home</a>
        </div>
      </section>`);
    return;
  }

  setApp(`
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="#/">Home</a><span>/</span><span>Admin</span></div>
        <h1>Dashboard.</h1>
        <p>Kelola produk, kategori, stok, dan pesanan RUNSTORE dari satu tempat.</p>
      </div>
    </section>
    <section class="section section--light">
      <div class="container">
        <div class="admin-tabs" id="admin-tabs">
          ${TABS.map(
            ([key, label], index) =>
              `<button type="button" data-tab="${key}" class="${index === 0 ? "is-active" : ""}">${label}</button>`,
          ).join("")}
        </div>
        <div id="admin-content" style="margin-top:26px"></div>
      </div>
    </section>`);

  const content = document.getElementById("admin-content");

  const loadOverview = async () => {
    const [statsRes, recentRes, lowRes] = await Promise.all([
      api("/admin/stats"),
      api("/admin/recent-orders"),
      api("/admin/low-stock"),
    ]);
    const stats = statsRes.data;
    content.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><span>Total Penjualan</span><strong>${money(stats.revenue)}</strong><small>Dari pesanan terverifikasi</small></div>
        <div class="stat-card"><span>Total Pesanan</span><strong>${stats.totalOrders}</strong><small>Semua status</small></div>
        <div class="stat-card"><span>Total Produk</span><strong>${stats.totalProducts}</strong><small>${stats.lowStock} stok menipis</small></div>
        <div class="stat-card"><span>Total User</span><strong>${stats.totalUsers}</strong><small>Akun terdaftar</small></div>
      </div>
      <div class="admin-grid">
        <div class="panel-card">
          <h3>Pesanan Terbaru</h3>
          <div class="table-wrap">
            <table class="admin-table">
              <thead><tr><th>Order</th><th>Penerima</th><th>Total</th><th>Status</th><th>Tanggal</th></tr></thead>
              <tbody>
                ${recentRes.data
                  .map(
                    (order) => `<tr>
                      <td><b>${escapeHtml(order.orderNumber)}</b></td>
                      <td>${escapeHtml(order.recipientName)}</td>
                      <td>${money(order.total)}</td>
                      <td>${statusBadge(order.paymentStatus)}</td>
                      <td>${formatDate(order.createdAt)}</td>
                    </tr>`,
                  )
                  .join("") || '<tr><td colspan="5">Belum ada pesanan</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="panel-card">
          <h3>Stok Menipis</h3>
          ${lowRes.data
            .map(
              (product) => `<div class="low-stock-row">
                <img src="${escapeHtml(product.imageUrl)}" alt="" />
                <div><b>${escapeHtml(product.name)}</b><span>${product.stock} pcs tersisa</span></div>
              </div>`,
            )
            .join("") || "<p>Semua stok aman.</p>"}
        </div>
      </div>`;
  };

  const openProductModal = (product, categories) => {
    const edit = Boolean(product);
    openModal(`
      <div class="modal__head">
        <h2>${edit ? "Edit Produk" : "Tambah Produk"}</h2>
        <button type="button" class="modal__close" data-close-modal>&times;</button>
      </div>
      <form id="product-form" class="modal-form">
        <div class="field"><label>Nama Produk</label><input name="name" required maxlength="180" value="${escapeHtml(product?.name || "")}" /></div>
        <div class="field"><label>Slug (opsional)</label><input name="slug" maxlength="180" value="${escapeHtml(product?.slug || "")}" placeholder="dibuat otomatis dari nama" /></div>
        <div class="field"><label>Kategori</label><select name="categoryId" required>${categories.map((category) => `<option value="${category.id}" ${product?.categoryId === category.id ? "selected" : ""}>${escapeHtml(category.name)}</option>`).join("")}</select></div>
        <div class="field"><label>Deskripsi</label><textarea name="description" required maxlength="5000">${escapeHtml(product?.description || "")}</textarea></div>
        <div class="modal-form__row">
          <div class="field"><label>Harga (Rp)</label><input name="price" type="number" min="1" required value="${product?.price || ""}" /></div>
          <div class="field"><label>Harga Coret (Rp)</label><input name="compareAtPrice" type="number" min="1" value="${product?.compareAtPrice || ""}" /></div>
        </div>
        <div class="modal-form__row">
          <div class="field"><label>Stok</label><input name="stock" type="number" min="0" required value="${product?.stock ?? 0}" /></div>
          <div class="field"><label>Ukuran (pisah koma)</label><input name="sizes" value="${escapeHtml((product?.sizes || []).join(", "))}" placeholder="S, M, L, XL" /></div>
        </div>
        <div class="field"><label>URL Gambar</label><input name="imageUrl" value="${escapeHtml(product?.imageUrl || "")}" placeholder="https://..." /></div>
        <div class="modal-form__row">
          <div class="field"><label>Badge</label><select name="badge"><option value="">Tanpa badge</option>${["new", "best", "sale"].map((badge) => `<option value="${badge}" ${product?.badge === badge ? "selected" : ""}>${badge}</option>`).join("")}</select></div>
          <div class="field"><label>Status</label><select name="isActive"><option value="true" ${product?.isActive !== false ? "selected" : ""}>Aktif</option><option value="false" ${product?.isActive === false ? "selected" : ""}>Nonaktif</option></select></div>
        </div>
        <label class="check-row"><input type="checkbox" name="isFeatured" ${product?.isFeatured ? "checked" : ""} /><span>Produk unggulan</span></label>
        <div class="modal-actions">
          <button type="button" class="btn btn--outline-dark" data-close-modal>Batal</button>
          <button type="submit" class="btn btn--primary">${edit ? "Simpan Perubahan" : "Buat Produk"}</button>
        </div>
      </form>`);

    document.getElementById("product-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = Object.fromEntries(new FormData(event.target));
      const body = {
        name: form.name,
        slug: form.slug || undefined,
        categoryId: Number(form.categoryId),
        description: form.description,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        stock: Number(form.stock),
        imageUrl: form.imageUrl || "",
        sizes: form.sizes
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        badge: form.badge || null,
        isActive: form.isActive === "true",
        isFeatured: form.isFeatured === "on",
        ...(product?.gallery ? { gallery: product.gallery } : {}),
      };

      try {
        if (edit) await api(`/products/${product.id}`, { method: "PUT", body });
        else await api("/products", { method: "POST", body });
        closeModal();
        toast(edit ? "Produk diperbarui" : "Produk dibuat");
        loadProducts();
      } catch (error) {
        toast(error.message, "error");
      }
    });
  };

  const loadProducts = async () => {
    const [productsRes, categoriesRes] = await Promise.all([
      api("/products?includeInactive=true&limit=50"),
      api("/categories?includeInactive=true"),
    ]);
    const products = productsRes.data.items;
    const categories = categoriesRes.data;

    content.innerHTML = `
      <div class="admin-toolbar">
        <div><h2>Produk</h2><p>${products.length} produk terdaftar</p></div>
        <button type="button" class="btn btn--primary" id="add-product">+ Tambah Produk</button>
      </div>
      <div class="panel-card">
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr><th>Produk</th><th>Kategori</th><th>Harga</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              ${products
                .map(
                  (product) => `<tr>
                    <td><div class="table-product"><img src="${escapeHtml(product.imageUrl)}" alt="" /><div><b>${escapeHtml(product.name)}</b><span>${escapeHtml(product.slug)}</span></div></div></td>
                    <td>${escapeHtml(product.category?.name || "-")}</td>
                    <td>${money(product.price)}</td>
                    <td>${product.stock}</td>
                    <td>${product.isActive ? statusBadge("active") : statusBadge("inactive")}</td>
                    <td><div class="table-actions">
                      <button type="button" data-product-edit="${product.id}">Edit</button>
                      <button type="button" data-product-toggle="${product.id}" data-active="${product.isActive}">${product.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
                      <button type="button" class="danger" data-product-delete="${product.id}">Hapus</button>
                    </div></td>
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`;

    document.getElementById("add-product").addEventListener("click", () => openProductModal(null, categories));

    document.querySelectorAll("[data-product-edit]").forEach((button) => {
      button.addEventListener("click", () => {
        const product = products.find((item) => item.id === Number(button.dataset.productEdit));
        openProductModal(product, categories);
      });
    });

    document.querySelectorAll("[data-product-toggle]").forEach((button) => {
      button.addEventListener("click", async () => {
        const id = Number(button.dataset.productToggle);
        const next = button.dataset.active !== "true";
        try {
          await api(`/products/${id}`, { method: "PUT", body: { isActive: next } });
          toast(next ? "Produk diaktifkan" : "Produk dinonaktifkan");
          loadProducts();
        } catch (error) {
          toast(error.message, "error");
        }
      });
    });

    document.querySelectorAll("[data-product-delete]").forEach((button) => {
      button.addEventListener("click", async () => {
        if (!window.confirm("Hapus produk ini? Produk akan dinonaktifkan dari katalog.")) return;
        try {
          await api(`/products/${button.dataset.productDelete}`, { method: "DELETE" });
          toast("Produk dihapus dari katalog");
          loadProducts();
        } catch (error) {
          toast(error.message, "error");
        }
      });
    });
  };

  const openCategoryModal = (category) => {
    const edit = Boolean(category);
    openModal(`
      <div class="modal__head">
        <h2>${edit ? "Edit Kategori" : "Tambah Kategori"}</h2>
        <button type="button" class="modal__close" data-close-modal>&times;</button>
      </div>
      <form id="category-form" class="modal-form">
        <div class="field"><label>Nama Kategori</label><input name="name" required maxlength="100" value="${escapeHtml(category?.name || "")}" /></div>
        <div class="field"><label>Slug</label><input name="slug" maxlength="100" value="${escapeHtml(category?.slug || "")}" placeholder="dibuat otomatis" /></div>
        <div class="field"><label>Deskripsi</label><textarea name="description" maxlength="1000">${escapeHtml(category?.description || "")}</textarea></div>
        <div class="field"><label>URL Gambar</label><input name="imageUrl" value="${escapeHtml(category?.imageUrl || "")}" /></div>
        <div class="field"><label>Status</label><select name="isActive"><option value="true" ${category?.isActive !== false ? "selected" : ""}>Aktif</option><option value="false" ${category?.isActive === false ? "selected" : ""}>Nonaktif</option></select></div>
        <div class="modal-actions">
          <button type="button" class="btn btn--outline-dark" data-close-modal>Batal</button>
          <button type="submit" class="btn btn--primary">${edit ? "Simpan" : "Buat Kategori"}</button>
        </div>
      </form>`);

    document.getElementById("category-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = Object.fromEntries(new FormData(event.target));
      const body = {
        name: form.name,
        slug: form.slug || undefined,
        description: form.description || null,
        imageUrl: form.imageUrl || null,
        isActive: form.isActive === "true",
      };
      try {
        if (edit) await api(`/categories/${category.id}`, { method: "PUT", body });
        else await api("/categories", { method: "POST", body });
        closeModal();
        toast(edit ? "Kategori diperbarui" : "Kategori dibuat");
        loadCategories();
      } catch (error) {
        toast(error.message, "error");
      }
    });
  };

  const loadCategories = async () => {
    const { data: categories } = await api("/categories?includeInactive=true");
    content.innerHTML = `
      <div class="admin-toolbar">
        <div><h2>Kategori</h2><p>${categories.length} kategori terdaftar</p></div>
        <button type="button" class="btn btn--primary" id="add-category">+ Tambah Kategori</button>
      </div>
      <div class="panel-card">
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr><th>Kategori</th><th>Slug</th><th>Produk</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              ${categories
                .map(
                  (category) => `<tr>
                    <td><div class="table-product"><img src="${escapeHtml(category.imageUrl || "")}" alt="" /><div><b>${escapeHtml(category.name)}</b><span>${escapeHtml(category.description || "")}</span></div></div></td>
                    <td>${escapeHtml(category.slug)}</td>
                    <td>${category.productCount}</td>
                    <td>${category.isActive ? statusBadge("active") : statusBadge("inactive")}</td>
                    <td><div class="table-actions">
                      <button type="button" data-category-edit="${category.id}">Edit</button>
                      <button type="button" data-category-toggle="${category.id}" data-active="${category.isActive}">${category.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
                    </div></td>
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`;

    document.getElementById("add-category").addEventListener("click", () => openCategoryModal(null));
    document.querySelectorAll("[data-category-edit]").forEach((button) => {
      button.addEventListener("click", () => {
        const category = categories.find((item) => item.id === Number(button.dataset.categoryEdit));
        openCategoryModal(category);
      });
    });
    document.querySelectorAll("[data-category-toggle]").forEach((button) => {
      button.addEventListener("click", async () => {
        const next = button.dataset.active !== "true";
        try {
          await api(`/categories/${button.dataset.categoryToggle}`, {
            method: "PUT",
            body: { isActive: next },
          });
          toast(next ? "Kategori diaktifkan" : "Kategori dinonaktifkan");
          loadCategories();
        } catch (error) {
          toast(error.message, "error");
        }
      });
    });
  };

  const loadStock = async () => {
    const { data } = await api("/products?includeInactive=true&limit=50");
    const products = data.items.sort((a, b) => a.stock - b.stock);
    content.innerHTML = `
      <div class="admin-toolbar"><div><h2>Manajemen Stok</h2><p>Perbarui stok produk secara langsung</p></div></div>
      <div class="panel-card">
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr><th>Produk</th><th>Stok Saat Ini</th><th>Ubah Stok</th><th>Aksi</th></tr></thead>
            <tbody>
              ${products
                .map(
                  (product) => `<tr>
                    <td><div class="table-product"><img src="${escapeHtml(product.imageUrl)}" alt="" /><div><b>${escapeHtml(product.name)}</b><span>${escapeHtml(product.slug)}</span></div></div></td>
                    <td><b style="color:${product.stock <= 5 ? "#d33" : "inherit"}">${product.stock} pcs</b></td>
                    <td><input type="number" min="0" class="stock-input" id="stock-${product.id}" value="${product.stock}" /></td>
                    <td><button type="button" data-stock-save="${product.id}">Simpan</button></td>
                  </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`;

    document.querySelectorAll("[data-stock-save]").forEach((button) => {
      button.addEventListener("click", async () => {
        const id = button.dataset.stockSave;
        const stock = Number(document.getElementById(`stock-${id}`).value);
        try {
          await api(`/products/${id}/stock`, { method: "PATCH", body: { stock } });
          toast("Stok diperbarui");
          loadStock();
        } catch (error) {
          toast(error.message, "error");
        }
      });
    });
  };

  const loadAdminOrders = async () => {
    const { data: orders } = await api("/admin/orders");
    content.innerHTML = `
      <div class="admin-toolbar"><div><h2>Pesanan</h2><p>${orders.length} pesanan masuk</p></div></div>
      <div class="panel-card">
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr><th>Order</th><th>Penerima</th><th>Total</th><th>Pembayaran</th><th>Status Pesanan</th><th>Aksi</th></tr></thead>
            <tbody>
              ${orders
                .map(
                  (order) => `<tr>
                    <td><b>${escapeHtml(order.orderNumber)}</b><span style="display:block;color:var(--muted-dark);font-size:11px">${formatDate(order.createdAt)}</span></td>
                    <td>${escapeHtml(order.recipientName)}</td>
                    <td>${money(order.total)}</td>
                    <td>${statusBadge(order.paymentStatus)}</td>
                    <td><select class="order-status-select" data-order-id="${order.id}">${ORDER_STATUSES.map((status) => `<option value="${status}" ${order.status === status ? "selected" : ""}>${status}</option>`).join("")}</select></td>
                    <td><button type="button" data-order-detail="${order.id}">Detail</button></td>
                  </tr>`,
                )
                .join("") || '<tr><td colspan="6">Belum ada pesanan</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;

    document.querySelectorAll("[data-order-id]").forEach((select) => {
      select.addEventListener("change", async () => {
        try {
          await api(`/admin/orders/${select.dataset.orderId}/status`, {
            method: "PATCH",
            body: { status: select.value },
          });
          toast("Status pesanan diperbarui");
        } catch (error) {
          toast(error.message, "error");
        }
      });
    });

    document.querySelectorAll("[data-order-detail]").forEach((button) => {
      button.addEventListener("click", () => {
        const order = orders.find((item) => item.id === Number(button.dataset.orderDetail));
        openModal(`
          <div class="modal__head"><h2>${escapeHtml(order.orderNumber)}</h2><button type="button" class="modal__close" data-close-modal>&times;</button></div>
          <p><b>${escapeHtml(order.recipientName)}</b> &middot; ${escapeHtml(order.phone)}<br />${escapeHtml(order.addressLine)}, ${escapeHtml(order.city)}, ${escapeHtml(order.province)} ${escapeHtml(order.postalCode)}</p>
          <div class="checkout-items">
            ${order.items
              .map(
                (item) => `<div class="checkout-item"><img src="${escapeHtml(item.productImage)}" alt="" /><div><b>${escapeHtml(item.productName)}</b><span>${item.quantity}x &middot; ${escapeHtml(item.size || "-")}</span></div><strong>${money(item.subtotal)}</strong></div>`,
              )
              .join("")}
          </div>
          <div class="summary-row summary-row--total"><span>Total</span><b>${money(order.total)}</b></div>
          <div class="modal-actions"><button type="button" class="btn btn--primary" data-close-modal>Tutup</button></div>`);
      });
    });
  };

  const loaders = {
    overview: loadOverview,
    products: loadProducts,
    categories: loadCategories,
    stock: loadStock,
    orders: loadAdminOrders,
  };

  document.querySelectorAll("[data-tab]").forEach((button) => {
    button.addEventListener("click", async () => {
      document.querySelectorAll("[data-tab]").forEach((item) => item.classList.remove("is-active"));
      button.classList.add("is-active");
      content.innerHTML = '<div class="empty-state"><h3>Memuat...</h3></div>';
      try {
        await loaders[button.dataset.tab]();
      } catch (error) {
        content.innerHTML = `<div class="empty-state"><h3>Gagal memuat</h3><p>${escapeHtml(error.message)}</p></div>`;
      }
    });
  });

  try {
    await loadOverview();
  } catch (error) {
    content.innerHTML = `<div class="empty-state"><h3>Gagal memuat dashboard</h3><p>${escapeHtml(error.message)}</p></div>`;
  }
};
