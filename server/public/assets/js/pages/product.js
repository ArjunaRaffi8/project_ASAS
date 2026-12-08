import { api, escapeHtml, money, productCard, setApp, toast } from "../core.js";
import { addToCart } from "../cart-actions.js";

export const renderProduct = async (slug) => {
  setApp(`
    <section class="section">
      <div class="container" id="product-view">
        <div class="product-grid">${Array.from({ length: 3 }).map(() => '<div class="skeleton"><div class="skeleton__media"></div><div class="skeleton__body"><div class="skeleton__line"></div><div class="skeleton__line" style="width:60%"></div></div></div>').join("")}</div>
      </div>
    </section>`);

  try {
    const { data: product } = await api(`/products/${encodeURIComponent(slug)}`);
    const images = [...new Set([product.imageUrl, ...(product.gallery || [])].filter(Boolean))];
    if (!images.length) images.push("");
    const sizes = product.sizes || [];

    setApp(`
      <section class="section">
        <div class="container">
          <div class="breadcrumb" style="margin-bottom:26px;color:var(--muted-dark)">
            <a href="#/">Home</a><span>/</span>
            <a href="#/shop">Shop</a><span>/</span>
            <a href="#/shop?category=${encodeURIComponent(product.category?.slug || "")}">${escapeHtml(product.category?.name || "Produk")}</a>
            <span>/</span><span>${escapeHtml(product.name)}</span>
          </div>

          <div class="detail-layout">
            <div class="detail-gallery">
              <div class="detail-main-image"><img id="detail-image" src="${escapeHtml(images[0])}" alt="${escapeHtml(product.name)}" /></div>
              ${images.length > 1 ? `<div class="detail-thumbs">${images.map((image, index) => `<button type="button" class="detail-thumb ${index === 0 ? "is-active" : ""}" data-image="${escapeHtml(image)}"><img src="${escapeHtml(image)}" alt="Foto ${index + 1}" /></button>`).join("")}</div>` : ""}
            </div>

            <div class="detail-info">
              ${product.badge ? `<span class="product-card__badge product-card__badge--${product.badge}" style="position:static;display:inline-block;margin-bottom:14px">${{ new: "New Arrival", best: "Best Seller", sale: "Special Sale" }[product.badge]}</span>` : ""}
              <h1>${escapeHtml(product.name)}</h1>
              <div class="detail-price">
                <strong>${money(product.price)}</strong>
                ${product.compareAtPrice && product.compareAtPrice > product.price ? `<s>${money(product.compareAtPrice)}</s><span class="detail-discount">Hemat ${Math.round((1 - product.price / product.compareAtPrice) * 100)}%</span>` : ""}
              </div>
              <p class="detail-description">${escapeHtml(product.description)}</p>

              ${
                sizes.length
                  ? `<div class="detail-block">
                      <div class="detail-block__head"><span>Pilih Ukuran</span><button type="button" id="size-guide">Panduan Ukuran</button></div>
                      <div class="size-options" id="size-options">
                        ${sizes.map((size) => `<button type="button" class="size-btn" data-size="${escapeHtml(size)}">${escapeHtml(size)}</button>`).join("")}
                      </div>
                    </div>`
                  : ""
              }

              <div class="detail-block">
                <div class="detail-block__head"><span>Jumlah</span><small>Stok: ${product.stock} pcs</small></div>
                <div class="qty-control" id="detail-qty">
                  <button type="button" data-step="-1" aria-label="Kurangi">&minus;</button>
                  <span id="qty-value">1</span>
                  <button type="button" data-step="1" aria-label="Tambah">+</button>
                </div>
              </div>

              <div class="detail-actions">
                <button type="button" class="btn btn--primary" id="detail-add" ${product.stock <= 0 ? "disabled" : ""}>${product.stock <= 0 ? "Stok Habis" : "Tambah ke Keranjang"}</button>
                <button type="button" class="btn btn--dark" id="detail-buy" ${product.stock <= 0 ? "disabled" : ""}>Beli Sekarang</button>
              </div>

              <div class="detail-meta">
                <div><span>Kategori</span><b>${escapeHtml(product.category?.name || "-")}</b></div>
                <div><span>Terjual</span><b>${product.soldCount} pcs</b></div>
                <div><span>Kondisi</span><b>Baru / Original</b></div>
              </div>
              <div class="detail-note">Gratis ongkir untuk pesanan di atas Rp 500.000. Pembayaran QRIS tersedia saat checkout.</div>
            </div>
          </div>

          <div style="margin-top:84px">
            <div class="section__head">
              <div><span class="eyebrow">YOU MAY ALSO LIKE</span><h2>Produk Serupa</h2></div>
              <a class="text-link" href="#/shop">Lihat semua &rarr;</a>
            </div>
            <div class="product-grid" id="related-products"></div>
          </div>
        </div>
      </section>`);

    let selectedSize = sizes.length === 1 ? sizes[0] : "";
    let quantity = 1;

    if (selectedSize) {
      document.querySelector(`[data-size="${CSS.escape(selectedSize)}"]`)?.classList.add("is-active");
    }

    document.querySelectorAll("[data-size]").forEach((button) => {
      button.addEventListener("click", () => {
        selectedSize = button.dataset.size;
        document.querySelectorAll("[data-size]").forEach((item) => item.classList.remove("is-active"));
        button.classList.add("is-active");
      });
    });

    document.getElementById("size-guide")?.addEventListener("click", () => {
      toast(`Panduan ukuran: ${sizes.join(" / ")}`);
    });

    document.querySelectorAll("#detail-qty [data-step]").forEach((button) => {
      button.addEventListener("click", () => {
        const step = Number(button.dataset.step);
        quantity = Math.min(Math.max(1, quantity + step), product.stock);
        document.getElementById("qty-value").textContent = String(quantity);
      });
    });

    document.querySelectorAll("[data-image]").forEach((button) => {
      button.addEventListener("click", () => {
        document.getElementById("detail-image").src = button.dataset.image;
        document.querySelectorAll("[data-image]").forEach((item) => item.classList.remove("is-active"));
        button.classList.add("is-active");
      });
    });

    const submit = async (buyNow) => {
      if (sizes.length && !selectedSize) {
        toast("Pilih ukuran terlebih dahulu", "error");
        return;
      }
      const success = await addToCart(product.id, selectedSize, quantity);
      if (success && buyNow) window.location.hash = "#/checkout";
    };

    document.getElementById("detail-add").addEventListener("click", () => submit(false));
    document.getElementById("detail-buy").addEventListener("click", () => submit(true));

    const relatedPath = product.category?.slug
      ? `/products?category=${encodeURIComponent(product.category.slug)}&limit=5`
      : "/products?limit=5";
    const { data: related } = await api(relatedPath);
    const relatedItems = related.items.filter((item) => item.id !== product.id).slice(0, 4);
    document.getElementById("related-products").innerHTML = relatedItems.length
      ? relatedItems.map(productCard).join("")
      : `<div class="empty-state"><h3>Belum ada produk serupa</h3><p>Cek koleksi lengkap kami.</p></div>`;
  } catch (error) {
    setApp(`
      <section class="section">
        <div class="container empty-state">
          <h3>Produk tidak ditemukan</h3>
          <p>${escapeHtml(error.message)}</p>
          <a class="btn btn--primary" href="#/shop">Kembali ke Shop</a>
        </div>
      </section>`);
  }
};
