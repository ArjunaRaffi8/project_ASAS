import { api, escapeHtml, productCard, skeletonGrid, setApp } from "../core.js";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1800&q=85";

const featureIcon = (path) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;

export const renderHome = async () => {
  setApp(`
    <section class="hero">
      <img class="hero__bg" src="${HERO_IMAGE}" alt="Atlet sedang berlari" fetchpriority="high" />
      <div class="container hero__content">
        <span class="eyebrow">RUNSTORE / RUNNING GEAR</span>
        <h1>Langkah<br />Lebih <em>Jauh.</em></h1>
        <p>Perlengkapan lari pilihan yang ringan, nyaman, dan siap menemani setiap kilometer. Dari latihan pertama sampai garis finish.</p>
        <div class="hero__actions">
          <a class="btn btn--primary" href="#/shop">Belanja Sekarang</a>
          <a class="btn btn--outline" href="#/shop?sort=best">Lihat Best Seller</a>
        </div>
        <div class="hero__meta">
          <div><strong id="stat-products">-</strong><span>Produk Pilihan</span></div>
          <div><strong id="stat-categories">-</strong><span>Kategori Lari</span></div>
          <div><strong>100%</strong><span>Original Gear</span></div>
        </div>
      </div>
    </section>

    <section class="section section--light">
      <div class="container">
        <div class="section__head">
          <div>
            <span class="eyebrow">EXPLORE</span>
            <h2>Pilih Kebutuhanmu</h2>
          </div>
          <a class="text-link" href="#/shop">Semua kategori &rarr;</a>
        </div>
        <div class="category-grid" id="home-categories">${skeletonGrid(4)}</div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section__head">
          <div>
            <span class="eyebrow">FRESH DROP</span>
            <h2>Produk Terbaru</h2>
          </div>
          <a class="text-link" href="#/shop?sort=newest">Lihat semua &rarr;</a>
        </div>
        <div class="product-grid" id="home-new">${skeletonGrid(4)}</div>
      </div>
    </section>

    <section class="promo">
      <div class="container promo__inner">
        <div>
          <span class="eyebrow" style="color:#0b0b0c">LIMITED DEAL</span>
          <h2 id="promo-title">Diskon spesial<br />untuk pekan ini.</h2>
          <p id="promo-copy">Ambil gear favoritmu sebelum kehabisan. Stok terbatas untuk setiap ukuran.</p>
          <a class="btn btn--dark" href="#/shop?badge=sale">Lihat Promo</a>
        </div>
        <div style="font-size:clamp(80px,16vw,180px);font-weight:900;letter-spacing:-.08em;line-height:.8;opacity:.9" id="promo-number">SALE</div>
      </div>
    </section>

    <section class="section section--light">
      <div class="container">
        <div class="section__head">
          <div>
            <span class="eyebrow">MOST WANTED</span>
            <h2>Paling Laris</h2>
          </div>
          <a class="text-link" href="#/shop?sort=best">Lihat semua &rarr;</a>
        </div>
        <div class="product-grid" id="home-best">${skeletonGrid(4)}</div>
      </div>
    </section>

    <section class="section section--dark">
      <div class="container">
        <div class="section__head">
          <div>
            <span class="eyebrow">WHY RUNSTORE</span>
            <h2>Built for Your Stride</h2>
          </div>
          <p>Kami bukan sekadar toko. Kami memahami kebutuhan pelari Indonesia.</p>
        </div>
        <div class="features">
          <div class="feature">
            <div class="feature__icon">${featureIcon('<path d="M12 3 4 7v5c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V7l-8-4Z"/><path d="m9 12 2 2 4-4"/>')}</div>
            <h3>100% Original</h3>
            <p>Setiap produk dijamin original dan melalui proses quality control sebelum dikirim.</p>
          </div>
          <div class="feature">
            <div class="feature__icon">${featureIcon('<path d="M3 7h11v10H3z"/><path d="M14 10h4l3 3v4h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>')}</div>
            <h3>Kirim Cepat</h3>
            <p>Pesanan diproses maksimal 1 hari kerja agar kamu segera bisa kembali berlari.</p>
          </div>
          <div class="feature">
            <div class="feature__icon">${featureIcon('<path d="M4 17V9m5 8V5m5 12v-6m5 6V7"/>')}</div>
            <h3>Data Real-Time</h3>
            <p>Stok, harga, dan status pesanan selalu diperbarui langsung dari sistem kami.</p>
          </div>
          <div class="feature">
            <div class="feature__icon">${featureIcon('<path d="M12 21s8-4.3 8-10a8 8 0 1 0-16 0c0 5.7 8 10 8 10Z"/><path d="M12 11v4m-2-2h4"/>')}</div>
            <h3>Lokal &amp; Peduli</h3>
            <p>UMKM Indonesia yang tumbuh bersama komunitas pelari di seluruh negeri.</p>
          </div>
        </div>
      </div>
    </section>
  `);

  try {
    const [categoriesRes, newRes, bestRes, allRes] = await Promise.all([
      api("/categories"),
      api("/products?sort=newest&limit=4"),
      api("/products?sort=best&limit=4"),
      api("/products?limit=50"),
    ]);

    const categories = categoriesRes.data;
    const products = allRes.data.items;

    document.getElementById("stat-products").textContent = allRes.data.meta.total;
    document.getElementById("stat-categories").textContent = categories.length;

    document.getElementById("home-categories").innerHTML = categories
      .map(
        (category) => `
        <a class="category-card" href="#/shop?category=${encodeURIComponent(category.slug)}">
          <img src="${escapeHtml(category.imageUrl || "")}" alt="${escapeHtml(category.name)}" loading="lazy" />
          <span class="category-card__arrow">&#8599;</span>
          <div class="category-card__body">
            <h3>${escapeHtml(category.name)}</h3>
            <span>${category.productCount} produk</span>
          </div>
        </a>`,
      )
      .join("");

    document.getElementById("home-new").innerHTML = newRes.data.items.map(productCard).join("");
    document.getElementById("home-best").innerHTML = bestRes.data.items.map(productCard).join("");

    const discounted = products.filter(
      (product) => product.compareAtPrice && product.compareAtPrice > product.price,
    );
    if (discounted.length) {
      const maxDiscount = Math.max(
        ...discounted.map((product) =>
          Math.round((1 - product.price / product.compareAtPrice) * 100),
        ),
      );
      document.getElementById("promo-number").textContent = `${maxDiscount}%`;
      document.getElementById("promo-title").innerHTML = `Diskon hingga<br /><em>${maxDiscount}%</em> hari ini.`;
      document.getElementById("promo-copy").textContent = `${discounted.length} produk dengan harga spesial Stok terbatas untuk ukuran tertentu.`;
    }
  } catch (error) {
    document.getElementById("stat-products").textContent = "0";
    document.getElementById("stat-categories").textContent = "0";
    document.getElementById("home-categories").innerHTML =
      `<div class="empty-state"><h3>Belum bisa memuat kategori</h3><p>${escapeHtml(error.message)}</p></div>`;
    document.getElementById("home-new").innerHTML =
      `<div class="empty-state"><h3>Belum bisa memuat produk</h3><p>${escapeHtml(error.message)}</p></div>`;
    document.getElementById("home-best").innerHTML = "";
  }
};
