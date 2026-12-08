import { api, escapeHtml, formatDate, isAuthenticated, money, setApp, toast } from "../core.js";

const BADGES = {
  pending: "status--pending",
  processing: "status--processing",
  shipped: "status--shipped",
  completed: "status--success",
  cancelled: "status--expired",
  success: "status--success",
  expired: "status--expired",
  failed: "status--failed",
  refunded: "status--failed",
};

const authGuard = () => {
  if (isAuthenticated()) return false;
  setApp(`
    <section class="section">
      <div class="container empty-state">
        <h3>Masuk untuk melihat pesanan</h3>
        <p>Riwayat transaksi tersimpan aman di akunmu.</p>
        <a class="btn btn--primary" href="#/login">Masuk Sekarang</a>
      </div>
    </section>`);
  return true;
};

export const renderOrders = async () => {
  if (authGuard()) return;

  setApp(`
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="#/">Home</a><span>/</span><span>Pesanan Saya</span></div>
        <h1>My Orders.</h1>
        <p>Pantau status pesanan dan pembayaran RUNSTORE-mu di sini.</p>
      </div>
    </section>
    <section class="section">
      <div class="container" id="orders-view">
        <div class="empty-state"><h3>Memuat pesanan...</h3></div>
      </div>
    </section>`);

  const view = document.getElementById("orders-view");
  try {
    const { data: orders } = await api("/orders");
    if (!orders.length) {
      view.innerHTML = `
        <div class="empty-state">
          <h3>Belum ada pesanan</h3>
          <p>Saat kamu checkout, pesananmu akan muncul di halaman ini.</p>
          <a class="btn btn--primary" href="#/shop">Mulai Belanja</a>
        </div>`;
      return;
    }

    view.innerHTML = `
      <div class="order-list">
        ${orders
          .map(
            (order) => `
            <article class="order-card">
              <div class="order-card__head">
                <div>
                  <span class="eyebrow">${escapeHtml(order.orderNumber)}</span>
                  <p>${formatDate(order.createdAt)} &middot; ${order.items.length} produk</p>
                </div>
                <div class="order-card__badges">
                  <span class="status-badge ${BADGES[order.status] || ""}">${escapeHtml(order.status)}</span>
                  <span class="status-badge ${BADGES[order.paymentStatus] || ""}">${escapeHtml(order.paymentStatus)}</span>
                </div>
              </div>
              <div class="order-card__items">
                ${order.items
                  .slice(0, 3)
                  .map(
                    (item) => `<img src="${escapeHtml(item.productImage)}" alt="${escapeHtml(item.productName)}" title="${escapeHtml(item.productName)}" />`,
                  )
                  .join("")}
                ${order.items.length > 3 ? `<span class="order-card__more">+${order.items.length - 3}</span>` : ""}
              </div>
              <div class="order-card__foot">
                <div><span>Total</span><b>${money(order.total)}</b></div>
                <div class="order-card__actions">
                  <a class="btn btn--outline-dark btn--sm" href="#/orders/${order.id}">Detail</a>
                  ${order.paymentStatus === "pending" ? `<a class="btn btn--primary btn--sm" href="#/payment/${encodeURIComponent(order.orderNumber)}">Bayar</a>` : ""}
                </div>
              </div>
            </article>`,
          )
          .join("")}
      </div>`;
  } catch (error) {
    view.innerHTML = `<div class="empty-state"><h3>Gagal memuat pesanan</h3><p>${escapeHtml(error.message)}</p></div>`;
  }
};

export const renderOrderDetail = async (id) => {
  if (authGuard()) return;

  setApp(`
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="#/">Home</a><span>/</span><a href="#/orders">Pesanan</a><span>/</span><span>Detail</span></div>
        <h1>Order Detail.</h1>
      </div>
    </section>
    <section class="section">
      <div class="container" id="order-detail-view">
        <div class="empty-state"><h3>Memuat pesanan...</h3></div>
      </div>
    </section>`);

  const view = document.getElementById("order-detail-view");
  try {
    const { data: order } = await api(`/orders/${id}`);
    view.innerHTML = `
      <div class="order-detail-layout">
        <div>
          <div class="panel-card">
            <div class="order-card__head">
              <div>
                <span class="eyebrow">${escapeHtml(order.orderNumber)}</span>
                <p>${formatDate(order.createdAt)}</p>
              </div>
              <div class="order-card__badges">
                <span class="status-badge ${BADGES[order.status] || ""}">${escapeHtml(order.status)}</span>
                <span class="status-badge ${BADGES[order.paymentStatus] || ""}">${escapeHtml(order.paymentStatus)}</span>
              </div>
            </div>
            <div class="checkout-items">
              ${order.items
                .map(
                  (item) => `
                  <div class="checkout-item">
                    <img src="${escapeHtml(item.productImage)}" alt="${escapeHtml(item.productName)}" />
                    <div>
                      <b>${escapeHtml(item.productName)}</b>
                      <span>${item.size ? escapeHtml(item.size) : "Free Size"} &middot; ${item.quantity}x &middot; ${money(item.unitPrice)}</span>
                    </div>
                    <strong>${money(item.subtotal)}</strong>
                  </div>`,
                )
                .join("")}
            </div>
            <div class="summary-row"><span>Subtotal</span><b>${money(order.subtotal)}</b></div>
            <div class="summary-row"><span>Ongkos Kirim</span><b>${money(order.shippingCost)}</b></div>
            <div class="summary-row summary-row--total"><span>Total</span><b>${money(order.total)}</b></div>
          </div>
        </div>

        <aside>
          <div class="panel-card">
            <h3>Alamat Pengiriman</h3>
            <p class="detail-address"><b>${escapeHtml(order.recipientName)}</b><br />${escapeHtml(order.phone)}<br />${escapeHtml(order.addressLine)}, ${escapeHtml(order.city)}, ${escapeHtml(order.province)} ${escapeHtml(order.postalCode)}</p>
            ${order.note ? `<p class="detail-address"><b>Catatan:</b> ${escapeHtml(order.note)}</p>` : ""}
          </div>
          <div class="panel-card">
            <h3>Pembayaran</h3>
            <div class="summary-row"><span>Metode</span><b>${escapeHtml(order.paymentMethod).toUpperCase()}</b></div>
            <div class="summary-row"><span>Status</span><b>${escapeHtml(order.paymentStatus)}</b></div>
            ${order.payment?.transactionId ? `<div class="summary-row"><span>ID Transaksi</span><b>${escapeHtml(order.payment.transactionId)}</b></div>` : ""}
            ${
              order.paymentStatus === "pending" && order.payment && (order.payment.qrImageUrl || order.payment.qrCode)
                ? `<div class="qr-frame">
                    ${order.payment.qrImageUrl ? `<img src="${escapeHtml(order.payment.qrImageUrl)}" alt="QRIS Pembayaran" />` : `<div class="qr-fallback">${escapeHtml(order.payment.qrCode)}</div>`}
                    <p>Scan QRIS ini menggunakan aplikasi pembayaranmu.</p>
                    ${order.payment.expiresAt ? `<small>Berlaku sampai ${formatDate(order.payment.expiresAt)}</small>` : ""}
                   </div>`
                : ""
            }
            <div class="payment-actions">
              ${order.paymentStatus === "pending" ? `<a class="btn btn--primary btn--block" href="#/payment/${encodeURIComponent(order.orderNumber)}">Bayar Sekarang</a>` : ""}
              ${order.paymentStatus === "pending" ? '<button type="button" class="btn btn--outline-dark btn--block" id="cancel-order">Batalkan Pesanan</button>' : ""}
              <a class="btn btn--outline-dark btn--block" href="#/orders">Kembali</a>
            </div>
          </div>
        </aside>
      </div>`;

    document.getElementById("cancel-order")?.addEventListener("click", async () => {
      if (!window.confirm("Batalkan pesanan ini?")) return;
      try {
        await api(`/orders/${order.id}/cancel`, { method: "POST" });
        toast("Pesanan dibatalkan");
        window.location.reload();
      } catch (error) {
        toast(error.message, "error");
      }
    });
  } catch (error) {
    view.innerHTML = `<div class="empty-state"><h3>Pesanan tidak ditemukan</h3><p>${escapeHtml(error.message)}</p><a class="btn btn--primary" href="#/orders">Kembali</a></div>`;
  }
};
