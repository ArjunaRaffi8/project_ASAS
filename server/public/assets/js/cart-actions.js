import { api, applyCart, isAuthenticated, navigate, toast } from "./core.js";

export const addToCart = async (productId, size = "", quantity = 1) => {
  if (!isAuthenticated()) {
    toast("Masuk terlebih dahulu untuk menambah ke keranjang", "error");
    navigate("/login");
    return false;
  }

  try {
    const { data } = await api("/cart", {
      method: "POST",
      body: { productId, quantity, size },
    });
    applyCart(data);
    toast("Produk ditambahkan ke keranjang");
    return true;
  } catch (error) {
    toast(error.message, "error");
    return false;
  }
};
