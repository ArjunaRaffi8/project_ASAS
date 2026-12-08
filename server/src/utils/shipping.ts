export const FREE_SHIPPING_THRESHOLD = 500000;

export const shippingCostFor = (subtotal: number) => {
  if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  const configured = Number(process.env.SHIPPING_FLAT_RATE);
  return Number.isFinite(configured) && configured > 0 ? Math.round(configured) : 20000;
};
