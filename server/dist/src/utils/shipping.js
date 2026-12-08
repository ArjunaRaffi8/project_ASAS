"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shippingCostFor = exports.FREE_SHIPPING_THRESHOLD = void 0;
exports.FREE_SHIPPING_THRESHOLD = 500000;
const shippingCostFor = (subtotal) => {
    if (subtotal >= exports.FREE_SHIPPING_THRESHOLD)
        return 0;
    const configured = Number(process.env.SHIPPING_FLAT_RATE);
    return Number.isFinite(configured) && configured > 0 ? Math.round(configured) : 20000;
};
exports.shippingCostFor = shippingCostFor;
