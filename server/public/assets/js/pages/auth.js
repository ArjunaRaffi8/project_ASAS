import { api, navigate, setSession, setApp, toast } from "../core.js";

export const renderAuth = (mode = "login") => {
  const isRegister = mode === "register";

  setApp(`
    <section class="auth-section">
      <div class="auth-visual">
        <div class="auth-visual__content">
          <span class="eyebrow">RUNSTORE MEMBERSHIP</span>
          <h2>Satu akun.<br />Semua gear<br /><em>lebih dekat.</em></h2>
          <p>Simpan keranjang, pantau pesanan, dan nikmati proses checkout yang lebih cepat.</p>
        </div>
      </div>
      <div class="auth-panel">
        <div class="auth-card">
          <span class="eyebrow">${isRegister ? "JOIN RUNSTORE" : "WELCOME BACK"}</span>
          <h1>${isRegister ? "Buat Akun" : "Masuk"}</h1>
          <p class="auth-card__sub">${isRegister ? "Daftar sekali, langsung bisa checkout." : "Masuk untuk melanjutkan perjalananmu."}</p>

          <form id="auth-form" class="auth-form">
            ${
              isRegister
                ? `<div class="field"><label for="username">Username</label><input id="username" name="username" minlength="3" maxlength="50" required placeholder="nama_pelari" /></div>`
                : ""
            }
            <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" required placeholder="nama@email.com" /></div>
            <div class="field"><label for="password">Password</label><input id="password" name="password" type="password" minlength="6" required placeholder="minimal 6 karakter" /></div>
            <div class="auth-error" id="auth-error" hidden></div>
            <button type="submit" class="btn btn--primary btn--block">${isRegister ? "Daftar Sekarang" : "Masuk"}</button>
          </form>

          <p class="auth-switch">
            ${isRegister ? "Sudah punya akun?" : "Belum punya akun?"}
            <a href="#/${isRegister ? "login" : "register"}">${isRegister ? "Masuk" : "Daftar gratis"}</a>
          </p>
        </div>
      </div>
    </section>
  `);

  document.getElementById("auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    const button = form.querySelector('button[type="submit"]');
    const errorBox = document.getElementById("auth-error");
    errorBox.hidden = true;
    button.disabled = true;
    button.textContent = "Tunggu...";

    const body = Object.fromEntries(new FormData(form));
    try {
      const { data } = await api(`/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        body,
      });
      setSession(data.token, data.user);
      const { refreshCartCount } = await import("../core.js");
      await refreshCartCount();
      toast(isRegister ? "Akun berhasil dibuat" : "Selamat datang kembali");
      navigate(data.user.role === "admin" ? "/admin" : "/account");
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      button.disabled = false;
      button.textContent = isRegister ? "Daftar Sekarang" : "Masuk";
    }
  });
};
