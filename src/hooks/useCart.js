import { useRef, useState } from 'react';
import { bagQuantity, cartFitsStock, confirmOrder, stockFor } from '../utils/inventory.js';
import { productImages } from '../utils/productMedia.js';
import { currentCart, notifyCatalog, placeOrder, quote } from '../lib/store.js';

export default function useCart(lang, t, onOpenCart, inventory, catalog) {
  const { state, commit, products } = inventory;
  const { orders, stock, cartRevision } = state;
  const cart = catalog.connected ? currentCart(state.cart, products) : state.cart;
  const [checkout, setCheckout] = useState(false);
  const [method, setMethod] = useState('cod');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const count = cart.reduce((total, item) => total + item.qty, 0);
  const { subtotal, shipping } = quote(cart, catalog.settings);
  const checkoutQuote = useRef(null);
  const version = JSON.stringify([cartRevision, shipping, cart.map(item => item.price)]);

  const canAdd = (product, size, color) => (
    bagQuantity(cart, product.id, size, color) < stockFor(stock, product, size, color)
  );
  const getCartStock = item => stockFor(stock, products.find(product => product.id === item.id), item.size, item.color);
  const hasStockConflict = !cartFitsStock(cart, stock, products);

  const add = async (product, size, color) => {
    const key = product.id + '|' + size + '|' + color;
    const error = await commit(current => {
      if (bagQuantity(current.cart, product.id, size, color) >= stockFor(current.stock, product, size, color)) {
        return { error: 'stockLimit' };
      }
      const item = {
        key,
        id: product.id,
        name_en: product.name_en,
        name_ar: product.name_ar,
        image: productImages(product, color)[0],
        price: product.price,
        size,
        color,
        qty: 1,
      };
      const nextCart = current.cart.some(line => line.key === key)
        ? current.cart.map(line => line.key === key ? { ...line, qty: line.qty + 1 } : line)
        : [...current.cart, item];
      return { ...current, cart: nextCart, cartRevision: current.cartRevision + 1 };
    });
    onOpenCart();
    setCheckout(false);
    setMessage(error ? t[error] : '');
  };

  const updateQty = async (key, delta) => {
    const error = await commit(current => {
      const item = current.cart.find(line => line.key === key);
      if (!item) return { error: 'cartChanged' };
      const product = products.find(product => product.id === item.id);
      if (delta > 0 && bagQuantity(current.cart, item.id, item.size, item.color) + delta
          > stockFor(current.stock, product, item.size, item.color)) {
        return { error: 'stockLimit' };
      }
      const nextCart = current.cart
        .map(line => line.key === key ? { ...line, qty: line.qty + delta } : line)
        .filter(line => line.qty > 0);
      return { ...current, cart: nextCart, cartRevision: current.cartRevision + 1 };
    });
    setMessage(error ? t[error] : '');
  };

  const submitOrder = async event => {
    event.preventDefault();
    if (submitLock.current || !cart.length) return;
    if (method === 'card') {
      setMessage(lang === 'ar'
        ? 'الدفع بالبطاقة غير متاح في النسخة التجريبية. اختاري الدفع عند الاستلام.'
        : 'Card payments are not connected. Select cash on delivery for a demo order.');
      return;
    }
    if (catalog.connected && (!catalog.ready || version !== checkoutQuote.current)) {
      setCheckout(false);
      setMessage(t.reviewCart);
      return;
    }
    const form = new FormData(event.currentTarget);
    const order = {
      id: Date.now(),
      name: form.get('name'),
      phone: form.get('phone'),
      address: form.get('address'),
      total: subtotal + shipping,
      method,
      date: new Date().toISOString(),
    };
    submitLock.current = true;
    setSubmitting(true);
    try {
      if (catalog.connected) {
        const { supabase } = await import('../lib/supabase.js');
        const result = await placeOrder({
          client: supabase, commit, revision: cartRevision, cart, shipping,
          buyer: { name: order.name, phone: order.phone, address: order.address },
        });
        if (result.error) {
          setMessage(t[result.error]);
          if (['cartChanged', 'stockConflict', 'reviewCart'].includes(result.error)) {
            setCheckout(false);
            catalog.refresh();
          }
        } else {
          setCheckout(false);
          setMessage(t.received + ' ' + result.receipt.slice(0, 8) + (result.clearError ? ' ' + t.storageError : ''));
          catalog.refresh();
          notifyCatalog();
        }
        return;
      }
      const error = await commit(current => confirmOrder(current, products, order, cartRevision));
      if (error) {
        setMessage(t[error]);
      } else {
        setCheckout(false);
        setMessage(t.success);
      }
    } catch {
      setMessage(t.checkoutUnknown);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };
  const backToCart = () => {
    setCheckout(false);
    setMessage('');
  };
  const startCheckout = () => {
    if (!catalog.ready || hasStockConflict) {
      setMessage(catalog.ready ? t.stockConflict : t.checkoutUnavailable);
      return;
    }
    checkoutQuote.current = version;
    setMessage('');
    setCheckout(true);
  };
  const openCart = () => {
    onOpenCart();
    backToCart();
  };
  return {
    cart, orders, checkout, method, setMethod, message, count, subtotal, shipping,
    add, updateQty, submitOrder, openCart, startCheckout, backToCart,
    canAdd, getCartStock, hasStockConflict, submitting,
  };
}
