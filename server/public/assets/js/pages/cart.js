import { api, applyCart, escapeHtml, isAuthenticated, money, setApp, toast } from "../core.js";
import { navigate } from "../core.js";

export const renderCart = async () => {
  setApp(`
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="#/">Home</a><span>/</span><span>Keranjang</span></div>
        <h1>Your Cart.</h1>
        <p>Periksa kembali gear pilihanmu sebelum melanjutkan ke pembayaran.</p>
      </div>
    </section>
    <section class="section">
      <div class="container" id="cart-view">
        <div class="empty-state"><h3>Memuat keranjang...</h3></div>
      </div>
    </section>`);

  const view = document.getElementById("cart-view");

  const paint = (cart) => {
    if (!cart.items.length) {
      view.innerHTML = `
        <div class="empty-state">
          <h3>Keranjang masih kosong</h3>
          <p>Yuk isi dengan perlengkapan lari yang kamu butuhkan.</p>
          <a class="btn btn--primary" href="#/shop">Mulai Belanja</a>
        </div>`;
      return;
    }

    const allSelected = cart.items.every((item) => item.selected);
    view.innerHTML = `
      <div class="cart-layout">
        <div class="cart-list">
          <div class="cart-list__head">
            <label class="check-row"><input type="checkbox" id="select-all" ${allSelected ? "checked" : ""} /><span>Pilih Semua (${cart.items.length})</span></label>
            <button type="button" class="text-link" id="clear-cart" style="border:0;background:none">Kosongkan</button>
          </div>
          ${cart.items
            .map(
              (item) => `
              <div class="cart-item ${item.selected ? "" : "is-unselected"}">
                <input type="checkbox" class="cart-item__check" data-select="${item.id}" ${item.selected ? "checked" : ""} aria-label="Pilih ${escapeHtml(item.name)}" />
                <a href="#/product/${escapeHtml(item.slug)}" class="cart-item__image"><img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" /></a>
                <div class="cart-item__info">
                  <a class="cart-item__name" href="#/product/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a>
                  <span>${item.size ? `Ukuran: ${escapeHtml(item.size)}` : "Free Size"}</span>
                  ${item.available ? "" : '<span class="cart-item__alert">Stok tidak tersedia</span>'}
                  <button type="button" class="cart-item__remove" data-remove="${item.id}">Hapus</button>
                </div>
                <div class="cart-item__qty">
                  <div class="qty-control">
                    <button type="button" data-qty="${item.id}" data-value="${item.quantity - 1}" ${item.quantity <= 1 ? "disabled" : ""}>&minus;</button>
                    <span>${item.quantity}</span>
                    <button type="button" data-qty="${item.id}" data-value="${item.quantity + 1}" ${item.quantity >= item.stock ? "disabled" : ""}>+</button>
                  </div>
                </div>
                <div class="cart-item__total">${money(item.lineTotal)}</div>
              </div>`,
            )
            .join("")}
        </div>

        <aside class="cart-summary">
          <h3>Ringkasan Belanja</h3>
          <div class="summary-row"><span>Total Item</span><b>${cart.summary.selectedQuantity} pcs</b></div>
          <div class="summary-row"><span>Subtotal</span><b>${money(cart.summary.subtotal)}</b></div>
          <div class="summary-row"><span>Ongkos Kirim</span><b>${cart.summary.subtotal > 0 && cart.summary.shipping === 0 ? "<em>GRATIS</em>" : money(cart.summary.shipping)}</b></div>
          <div class="summary-row summary-row--total"><span>Total</span><b>${money(cart.summary.total)}</b></div>
          ${
            cart.summary.freeShippingRemaining > 0
              ? `<div class="shipping-progress"><div class="shipping-progress__bar"><i style="width:${Math.min(100, (cart.summary.subtotal / 500000) * 100)}%"></i></div><span>Tambah ${money(cart.summary.freeShippingRemaining)} lagi untuk gratis ongkir</span></div>`
              : `<div class="shipping-progress"><span style="color:#1a9b5c;font-weight:700">Kamu dapat gratis ongkir!</span></div>`
          }
          <button type="button" class="btn btn--primary btn--block" id="cart-checkout" ${cart.summary.selectedQuantity === 0 ? "disabled" : ""}>Lanjut Checkout</button>
          <a class="btn btn--outline-dark btn--block" href="#/shop">Lanjut Belanja</a>
        </aside>
      </div>`;

    document.getElementById("select-all").addEventListener("change", async (event) => {
      await Promise.all(
        cart.items.map((item) =>
          api(`/cart/${item.id}/select`, { method: "PATCH", body: { selected: event.target.checked } }),
        ),
      );
      await reload();
    });

    document.querySelectorAll("[data-select]").forEach((input) => {
      input.addEventListener("change", async () => {
        await mutate(`/cart/${input.dataset.select}/select`, {
          method: "PATCH",
          body: { selected: input.checked },
        });
      });
    });

    document.querySelectorAll("[data-qty]").forEach((button) => {
      button.addEventListener("click", async () => {
        await mutate(`/cart/${button.dataset.qty}`, {
          method: "PUT",
          body: { quantity: Number(button.dataset.value) },
        });
      });
    });

    document.querySelectorAll("[data-remove]").forEach((button) => {
      button.addEventListener("click", async () => {
        await mutate(`/cart/${button.dataset.remove}`, { method: "DELETE" });
        toast("Produk dihapus dari keranjang");
      });
    });

    document.getElementById("clear-cart").addEventListener("click", async () => {
      if (!window.confirm("Kosongkan seluruh keranjang?")) return;
      await mutate("/cart", { method: "DELETE" });
      toast("Keranjang dikosongkan");
    });

    document.getElementById("cart-checkout").addEventListener("click", () => navigate("/checkout"));
  };

  const mutate = async (path, options) => {
    try {
      const { data } = await api(path, options);
      paint(applyCart(data));
    } catch (error) {
      toast(error.message, "error");
    }
  };

  const reload = async () => {
    const { data } = await api("/cart");
    paint(applyCart(data));
  };

  if (!isAuthenticated()) {
    view.innerHTML = `
      <div class="empty-state">
        <h3>Masuk untuk melihat keranjang</h3>
        <p>Keranjangmu tersimpan aman di akun RUNSTORE.</p>
        <a class="btn btn--primary" href="#/login">Masuk Sekarang</a>
      </div>`;
    return;
  }

  try {
    await reload();
  } catch (error) {
    view.innerHTML = `<div class="empty-state"><h3>Gagal memuat keranjang</h3><p>${escapeHtml(error.message)}</p></div>`;
  }
};
