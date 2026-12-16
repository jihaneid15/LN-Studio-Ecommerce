import { productColors } from './productMedia.js';

export const DEFAULT_STOCK = 10;
export const LOW_STOCK_THRESHOLD = 3;

export function productSizes(product) {
  return product.sizes?.length ? product.sizes : ['One Size'];
}

export function variantKey(productId, size, color) {
  return JSON.stringify(color === undefined ? [productId, size] : [productId, size, color]);
}

export function stockFor(stock, product, size, color) {
  if (!product || !productSizes(product).includes(size)) return 0;
  const colors = productColors(product);
  if (!colors.includes(color)) return 0;

  // The original size-only count belongs to the original default color.
  const originalColor = product.legacyStockColor ?? colors[0];
  const legacyQuantity = color === originalColor ? stock[variantKey(product.id, size)] : undefined;
  const key = variantKey(product.id, size, color);
  const local = stock[key] ?? legacyQuantity;
  if (!product.catalogStock) return local ?? DEFAULT_STOCK;
  // Local demo orders can reduce availability, but cannot sell a missing or
  // depleted remote option. Do not rewrite the saved browser inventory.
  const available = product.catalogStock[key] ?? 0;
  return Math.min(local ?? available, available);
}

export function bagQuantity(cart, productId, size, color) {
  return cart.reduce((total, item) => (
    item.id === productId && item.size === size && item.color === color ? total + item.qty : total
  ), 0);
}

export function cartFitsStock(cart, stock, products) {
  const quantities = new Map();
  const catalog = new Map(products.map(product => [product.id, product]));
  return cart.every(item => {
    if (!Number.isSafeInteger(item.qty) || item.qty < 1) return false;
    const key = variantKey(item.id, item.size, item.color);
    const quantity = (quantities.get(key) ?? 0) + item.qty;
    quantities.set(key, quantity);
    return quantity <= stockFor(stock, catalog.get(item.id), item.size, item.color);
  });
}

export function confirmOrder(state, products, order, expectedRevision) {
  if (state.cartRevision !== expectedRevision || !state.cart.length) {
    return { error: 'cartChanged' };
  }
  if (!cartFitsStock(state.cart, state.stock, products)) {
    return { error: 'stockConflict' };
  }

  const stock = { ...state.stock };
  const catalog = new Map(products.map(product => [product.id, product]));
  for (const item of state.cart) {
    const key = variantKey(item.id, item.size, item.color);
    stock[key] = stockFor(stock, catalog.get(item.id), item.size, item.color) - item.qty;
  }
  return {
    ...state,
    stock,
    orders: [{ ...order, items: state.cart }, ...state.orders],
    cart: [],
    cartRevision: state.cartRevision + 1,
  };
}

export function isStockQuantity(quantity) {
  return Number.isSafeInteger(quantity) && quantity >= 0;
}
