import { api, escapeHtml, isAuthenticated, money, navigate, setApp, toast } from "../core.js";

export const renderCheckout = async () => {
  if (!isAuthenticated()) {
    setApp(`
      <section class="section">
        <div class="container empty-state">
          <h3>Masuk untuk melanjutkan checkout</h3>
          <p>Data penerima dan riwayat pesanan akan tersimpan di akunmu.</p>
          <a class="btn btn--primary" href="#/login">Masuk Sekarang</a>
        </div>
      </section>`);
    return;
  }

  setApp(`
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="#/">Home</a><span>/</span><a href="#/cart">Keranjang</a><span>/</span><span>Checkout</span></div>
        <h1>Checkout.</h1>
        <p>Lengkapi data pengiriman, lalu pilih QRIS sebagai metode pembayaran.</p>
      </div>
    </section>
    <section class="section">
      <div class="container" id="checkout-view">
        <div class="empty-state"><h3>Memuat checkout...</h3></div>
      </div>
    </section>`);

  const view = document.getElementById("checkout-view");

  try {
    const [cartRes, profileRes] = await Promise.all([api("/cart"), api("/auth/profile")]);
    const cart = cartRes.data;
    const user = profileRes.data;

    if (!cart.summary.selectedQuantity) {
      view.innerHTML = `
        <div class="empty-state">
          <h3>Tidak ada produk yang dipilih</h3>
          <p>Pilih produk di keranjang terlebih dahulu.</p>
          <a class="btn btn--primary" href="#/cart">Kembali ke Keranjang</a>
        </div>`;
      return;
    }

    view.innerHTML = `
      <div class="checkout-layout">
        <div>
          <div class="panel-card">
            <h2>Data Penerima</h2>
            <form id="checkout-form" class="form-grid">
              <div class="field"><label for="recipientName">Nama Penerima</label><input id="recipientName" name="recipientName" required minlength="2" maxlength="100" value="${escapeHtml(user.fullName || user.username || "")}" /></div>
              <div class="field"><label for="phone">Nomor Telepon</label><input id="phone" name="phone" required pattern="[0-9+\-() ]{8,30}" value="${escapeHtml(user.phone || "")}" placeholder="081234567890" /></div>
              <div class="field field--full"><label for="addressLine">Alamat Lengkap</label><textarea id="addressLine" name="addressLine" required minlength="5" maxlength="500" placeholder="Nama jalan, nomor rumah, RT/RW">${escapeHtml(user.address || "")}</textarea></div>
              <div class="field"><label for="city">Kota</label><input id="city" name="city" required minlength="2" maxlength="100" value="Jakarta Selatan" /></div>
              <div class="field"><label for="province">Provinsi</label><input id="province" name="province" required minlength="2" maxlength="100" value="DKI Jakarta" /></div>
              <div class="field"><label for="postalCode">Kode Pos</label><input id="postalCode" name="postalCode" required pattern="[0-9]{5}" maxlength="5" placeholder="12345" /></div>
              <div class="field"><label for="note">Catatan (opsional)</label><input id="note" name="note" maxlength="500" placeholder="Contoh: kirim pagi hari" /></div>
            </form>
          </div>

          <div class="panel-card">
            <h2>Metode Pembayaran</h2>
            <label class="payment-option">
              <input type="radio" name="paymentMethod" value="qris" checked readonly />
              <span class="payment-option__logo">QRIS</span>
              <span class="payment-option__body">
                <b>Bayar dengan QRIS</b>
                <small>Pembayaran diproses melalui payment gateway resmi (Midtrans). QR dibuat setelah pesanan dibuat.</small>
              </span>
            </label>
            <div class="payment-notice">Integrasi API QRIS akan aktif otomatis setelah credential payment gateway tersedia. Pesanan tetap tersimpan dengan status <b>Pending</b> sampai pembayaran terverifikasi.</div>
          </div>
        </div>

        <aside class="checkout-summary">
          <h2>Ringkasan Pesanan</h2>
          <div class="checkout-items">
            ${cart.items
              .filter((item) => item.selected)
              .map(
                (item) => `
                <div class="checkout-item">
                  <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" />
                  <div>
                    <b>${escapeHtml(item.name)}</b>
                    <span>${item.size ? escapeHtml(item.size) : "Free Size"} &middot; ${item.quantity}x</span>
                  </div>
                  <strong>${money(item.lineTotal)}</strong>
                </div>`,
              )
              .join("")}
          </div>
          <div class="summary-row"><span>Subtotal</span><b>${money(cart.summary.subtotal)}</b></div>
          <div class="summary-row"><span>Ongkos Kirim</span><b>${cart.summary.shipping === 0 ? "GRATIS" : money(cart.summary.shipping)}</b></div>
          <div class="summary-row summary-row--total"><span>Total Bayar</span><b>${money(cart.summary.total)}</b></div>
          <button type="submit" form="checkout-form" class="btn btn--primary btn--block" id="pay-button">Buat Pesanan &amp; Lanjut Bayar</button>
          <p class="checkout-terms">Dengan melanjutkan, kamu menyetujui pembayaran QRIS melalui gateway resmi.</p>
        </aside>
      </div>`;

    document.getElementById("checkout-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = document.getElementById("pay-button");
      button.disabled = true;
      button.textContent = "Memproses...";

      const form = Object.fromEntries(new FormData(event.target));
      try {
        const { data: order } = await api("/orders/checkout", {
          method: "POST",
          body: { ...form, paymentMethod: "qris" },
        });
        toast("Pesanan berhasil dibuat");
        navigate(`/payment/${order.orderNumber}`);
      } catch (error) {
        toast(error.message, "error");
        button.disabled = false;
        button.textContent = "Buat Pesanan & Lanjut Bayar";
      }
    });
  } catch (error) {
    view.innerHTML = `<div class="empty-state"><h3>Gagal memuat checkout</h3><p>${escapeHtml(error.message)}</p><a class="btn btn--primary" href="#/cart">Kembali ke Keranjang</a></div>`;
  }
};
