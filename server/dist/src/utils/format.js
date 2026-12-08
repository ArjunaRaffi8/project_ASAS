"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseJsonArray = exports.formatCurrency = exports.slugify = void 0;
const slugify = (value) => value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
exports.slugify = slugify;
const formatCurrency = (value) => new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
}).format(value);
exports.formatCurrency = formatCurrency;
const parseJsonArray = (value) => {
    if (!value)
        return [];
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed.map(String) : [];
    }
    catch {
        return [];
    }
};
exports.parseJsonArray = parseJsonArray;
