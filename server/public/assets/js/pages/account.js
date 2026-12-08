import { api, clearSession, escapeHtml, isAuthenticated, navigate, setApp, setSession, toast } from "../core.js";

export const renderAccount = async () => {
  if (!isAuthenticated()) {
    setApp(`
      <section class="section">
        <div class="container empty-state">
          <h3>Masuk untuk melihat profil</h3>
          <p>Akunmu menyimpan alamat pengiriman dan riwayat pesanan.</p>
          <a class="btn btn--primary" href="#/login">Masuk Sekarang</a>
        </div>
      </section>`);
    return;
  }

  setApp(`
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="#/">Home</a><span>/</span><span>Akun Saya</span></div>
        <h1>My Account.</h1>
        <p>Kelola data diri dan keamanan akun RUNSTORE-mu.</p>
      </div>
    </section>
    <section class="section">
      <div class="container account-layout" id="account-view">
        <div class="empty-state"><h3>Memuat profil...</h3></div>
      </div>
    </section>`);

  const view = document.getElementById("account-view");

  try {
    const { data: user } = await api("/auth/profile");
    view.innerHTML = `
      <aside class="account-nav">
        <div class="account-avatar">${escapeHtml((user.fullName || user.username || "R").charAt(0).toUpperCase())}</div>
        <h3>${escapeHtml(user.fullName || user.username)}</h3>
        <p>${escapeHtml(user.email)}</p>
        <span class="account-role">${user.role === "admin" ? "ADMIN" : "MEMBER"}</span>
        <a href="#/orders">Riwayat Pesanan</a>
        ${user.role === "admin" ? '<a href="#/admin">Admin Dashboard</a>' : ""}
        <button type="button" id="logout-btn">Keluar</button>
      </aside>
      <div class="account-content">
        <div class="panel-card">
          <h2>Data Diri</h2>
          <form id="profile-form" class="form-grid">
            <div class="field"><label for="fullName">Nama Lengkap</label><input id="fullName" name="fullName" maxlength="100" value="${escapeHtml(user.fullName || "")}" /></div>
            <div class="field"><label for="phone">Nomor Telepon</label><input id="phone" name="phone" maxlength="30" value="${escapeHtml(user.phone || "")}" /></div>
            <div class="field field--full"><label for="address">Alamat</label><textarea id="address" name="address" maxlength="1000">${escapeHtml(user.address || "")}</textarea></div>
            <div class="field field--full"><button type="submit" class="btn btn--primary">Simpan Perubahan</button></div>
          </form>
        </div>
        <div class="panel-card">
          <h2>Ubah Password</h2>
          <form id="password-form" class="form-grid">
            <div class="field"><label for="currentPassword">Password Lama</label><input id="currentPassword" name="currentPassword" type="password" minlength="1" required /></div>
            <div class="field"><label for="newPassword">Password Baru</label><input id="newPassword" name="newPassword" type="password" minlength="6" required /></div>
            <div class="field field--full"><button type="submit" class="btn btn--dark">Perbarui Password</button></div>
          </form>
        </div>
      </div>`;

    document.getElementById("profile-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const body = Object.fromEntries(new FormData(event.target));
      try {
        const { data } = await api("/auth/profile", { method: "PUT", body });
        const token = localStorage.getItem("runstore_token");
        setSession(token, { ...user, ...data });
        toast("Profil berhasil disimpan");
      } catch (error) {
        toast(error.message, "error");
      }
    });

    document.getElementById("password-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const body = Object.fromEntries(new FormData(event.target));
      try {
        await api("/auth/password", { method: "PUT", body });
        event.target.reset();
        toast("Password berhasil diperbarui");
      } catch (error) {
        toast(error.message, "error");
      }
    });

    document.getElementById("logout-btn").addEventListener("click", async () => {
      await api("/auth/logout", { method: "POST" }).catch(() => null);
      clearSession();
      toast("Kamu telah keluar");
      navigate("/");
    });
  } catch (error) {
    view.innerHTML = `<div class="empty-state"><h3>Gagal memuat profil</h3><p>${escapeHtml(error.message)}</p></div>`;
  }
};
