import { api, escapeHtml, formatDate, money, setApp, toast } from "../core.js";

const STATUS_META = {
  pending: { label: "Menunggu Pembayaran", className: "status--pending" },
  success: { label: "Pembayaran Berhasil", className: "status--success" },
  expired: { label: "Kedaluwarsa", className: "status--expired" },
  failed: { label: "Pembayaran Gagal", className: "status--failed" },
  refunded: { label: "Dikembalikan", className: "status--failed" },
};

export const renderPayment = async (orderNumber) => {
  if (window.runstorePaymentTimer) clearInterval(window.runstorePaymentTimer);

  setApp(`
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="#/">Home</a><span>/</span><a href="#/orders">Pesanan</a><span>/</span><span>Pembayaran</span></div>
        <h1>Payment.</h1>
        <p>Selesaikan pembayaran QRIS untuk mengaktifkan pesananmu.</p>
      </div>
    </section>
    <section class="section">
      <div class="container" id="payment-content">
        <div class="empty-state"><h3>Memuat status pembayaran...</h3></div>
      </div>
    </section>`);

  const content = document.getElementById("payment-content");

  const load = async (silent = false) => {
    try {
      const { data } = await api(`/payments/order/${encodeURIComponent(orderNumber)}`);
      const { payment, order } = data;
      const meta = STATUS_META[payment.status] || STATUS_META.pending;
      const qrAvailable = Boolean(payment.qrImageUrl || payment.qrCode);

      content.innerHTML = `
        <div class="payment-layout">
          <div class="panel-card payment-card">
            <div class="payment-card__head">
              <div>
                <span class="eyebrow">ORDER ${escapeHtml(order.orderNumber)}</span>
                <h2>${meta.label}</h2>
              </div>
              <span class="status-badge ${meta.className}">${meta.label}</span>
            </div>
            <div class="payment-amount">
              <span>Total Pembayaran</span>
              <strong>${money(order.total)}</strong>
            </div>

            ${
              qrAvailable
                ? `<div class="qr-frame">
                    ${payment.qrImageUrl ? `<img src="${escapeHtml(payment.qrImageUrl)}" alt="QRIS Pembayaran" />` : `<div class="qr-fallback">${escapeHtml(payment.qrCode)}</div>`}
                    <p>Scan QRIS ini menggunakan aplikasi pembayaranmu.</p>
                    ${payment.expiresAt ? `<small>Berlaku sampai ${formatDate(payment.expiresAt)}</small>` : ""}
                   </div>`
                : `<div class="payment-pending-box">
                    <h3>${payment.status === "success" ? "Pembayaran dikonfirmasi" : "QRIS belum tersedia"}</h3>
                    <p>${
                      payment.status === "success"
                        ? "Pembayaran telah terverifikasi melalui webhook gateway. Pesananmu sekarang diproses."
                        : payment.status === "pending"
                          ? "Kredensial payment gateway belum dikonfigurasi. Pesananmu tersimpan dengan status <b>Pending</b> dan akan diperbarui setelah pembayaran diverifikasi melalui webhook."
                          : "Pembayaran tidak aktif. Silakan lihat detail pesanan untuk informasi lebih lanjut."
                    }</p>
                    <small>Provider: Midtrans &middot; Metode: QRIS</small>
                   </div>`
            }

            <div class="payment-actions">
              <button type="button" class="btn btn--primary" id="refresh-payment">Cek Status Pembayaran</button>
              <a class="btn btn--outline-dark" href="#/orders/${order.id}">Detail Pesanan</a>
            </div>
          </div>

          <aside class="panel-card payment-info">
            <h3>Informasi Transaksi</h3>
            <div class="summary-row"><span>Order</span><b>${escapeHtml(order.orderNumber)}</b></div>
            <div class="summary-row"><span>Metode</span><b>QRIS</b></div>
            <div class="summary-row"><span>Provider</span><b>Midtrans</b></div>
            <div class="summary-row"><span>Status</span><b>${meta.label}</b></div>
            <div class="summary-row"><span>Dibuat</span><b>${formatDate(payment.createdAt)}</b></div>
            ${payment.paidAt ? `<div class="summary-row"><span>Dibayar</span><b>${formatDate(payment.paidAt)}</b></div>` : ""}
            <div class="payment-note">Status pesanan hanya berubah menjadi lunas setelah notifikasi pembayaran terverifikasi oleh gateway.</div>
          </aside>
        </div>`;

      document.getElementById("refresh-payment").addEventListener("click", () => {
        load(true).then(() => toast("Status pembayaran diperbarui"));
      });

      if (payment.status !== "pending" && window.runstorePaymentTimer) {
        clearInterval(window.runstorePaymentTimer);
        window.runstorePaymentTimer = null;
      }
    } catch (error) {
      if (!silent) {
        content.innerHTML = `<div class="empty-state"><h3>Pembayaran tidak ditemukan</h3><p>${escapeHtml(error.message)}</p><a class="btn btn--primary" href="#/orders">Lihat Pesanan</a></div>`;
      }
    }
  };

  await load();
  window.runstorePaymentTimer = setInterval(() => load(true), 10000);
};
