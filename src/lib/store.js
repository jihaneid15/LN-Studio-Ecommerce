export const defaults = {
  store_name: 'L&N Studio', contact_email: '', contact_phone: '',
  shipping_fee: 80, free_shipping_from: 2000,
};

export function quote(cart, settings = defaults) {
  const cents = cart.reduce((total, item) => total + Math.round(item.price * 100) * item.qty, 0);
  return {
    subtotal: cents / 100,
    shipping: !cart.length || cents >= Math.round(settings.free_shipping_from * 100)
      ? 0 : Number(settings.shipping_fee),
  };
}

export function currentCart(cart, products) {
  const prices = new Map(products.map(p => [p.id, p.price]));
  return cart.map(item => ({ ...item, price: prices.get(item.id) ?? item.price }));
}

// Persist only the random attempt identifier with the cart. A timeout or reload
// must reuse it until a confirmed result or an explicit change to the cart.
export async function placeOrder({ client, commit, revision, buyer, cart, shipping }) {
  let requestId;
  const problem = await commit(current => {
    if (current.cartRevision !== revision || !current.cart.length) return { error: 'cartChanged' };
    requestId = current.attempt?.revision === revision ? current.attempt.id : crypto.randomUUID();
    return { ...current, attempt: { revision, id: requestId } };
  });
  if (problem) return { error: problem };
  try {
    const { data, error } = await client.rpc('place_store_order', {
      request_id: requestId, buyer, delivery: shipping,
      lines: cart.map(({ id, size, color, qty, price }) => ({ product_id: id, size, color, qty, price })),
    });
    if (error || !data) {
      const messages = { checkout_rate_limited: 'checkoutLimited', stock_changed: 'stockConflict', catalog_changed: 'reviewCart',
        invalid_checkout: 'invalidCheckout', checkout_key_conflict: 'orderConflict' };
      return { error: messages[error?.message] || 'checkoutUnknown' };
    }
    const clearError = await commit(current => {
      if (current.cartRevision !== revision || current.attempt?.id !== requestId) return current;
      return { ...current, attempt: null, cart: [], cartRevision: revision + 1 };
    });
    return { receipt: data, clearError };
  } catch {
    return { error: 'checkoutUnknown' };
  }
}

export function notifyCatalog() {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel('ln-catalog');
  channel.postMessage('changed');
  channel.close();
}

export const transitions = {
  pending: ['confirmed', 'cancelled'], confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'], delivered: [], cancelled: [],
};

export function level(stock) {
  return stock === 0 ? 'Out of stock' : stock <= 3 ? 'Low stock' : 'In stock';
}
