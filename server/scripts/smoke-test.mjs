const API = process.env.API_BASE || "http://localhost:3000/api";
const ORIGIN = API.replace(/\/api\/?$/, "");

let checks = 0;
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
  checks += 1;
  console.log(`OK  ${message}`);
};

async function request(path, options = {}) {
  const { method = "GET", token, body, expect = 200 } = options;
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await response.json().catch(() => ({}));
  assert(response.status === expect, `${method} ${path} -> ${response.status}`);
  return json;
}

async function main() {
  const health = await fetch(`${ORIGIN}/api/health`);
  assert(health.ok, "GET /api/health");

  const categories = await request("/categories");
  assert(categories.data.length > 0, `kategori tersedia (${categories.data.length})`);

  const products = await request("/products?limit=3");
  assert(products.data.items.length > 0, `produk tersedia (${products.data.meta.total})`);

  const stamp = Date.now();
  const password = `Smoke_${stamp}!`;
  const email = `smoke_${stamp}@runstore.test`;
  await request("/auth/register", {
    method: "POST",
    body: { username: `smoke${stamp}`, email, password },
    expect: 201,
  });

  const login = await request("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  const token = login.data.token;
  assert(Boolean(token), "login menghasilkan token");

  const profile = await request("/auth/profile", { token });
  assert(profile.data.email === email, "profile sesuai akun");

  const product = products.data.items[0];
  await request("/cart", {
    method: "POST",
    token,
    body: { productId: product.id, quantity: 1, size: product.sizes?.[0] ?? "" },
  });
  const cart = await request("/cart", { token });
  assert(cart.data.summary.itemCount === 1, "cart berisi 1 item");

  const checkout = await request("/orders/checkout", {
    method: "POST",
    token,
    body: {
      recipientName: "Smoke Runner",
      phone: "081234567890",
      addressLine: "Jl. Uji Coba No. 1",
      city: "Jakarta Selatan",
      province: "DKI Jakarta",
      postalCode: "12345",
      note: "Smoke test",
      paymentMethod: "qris",
    },
    expect: 201,
  });
  assert(Boolean(checkout.data.orderNumber), `checkout dibuat (${checkout.data.orderNumber})`);

  const payment = await request(`/payments/order/${checkout.data.orderNumber}`, { token });
  assert(payment.data.payment.status === "pending", "pembayaran awal pending");

  await request(`/orders/${checkout.data.id}/cancel`, { method: "POST", token });
  const cartAfter = await request("/cart", { token });
  assert(cartAfter.data.summary.itemCount === 0, "cart kosong setelah checkout");

  console.log(`\nSMOKE PASS — ${checks} checks`);
}

main().catch((error) => {
  console.error(`\nSMOKE FAIL — ${error.message}`);
  process.exit(1);
});
