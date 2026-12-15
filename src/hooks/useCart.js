import { useState } from 'react';
import useSaved from './useSaved.js';

export default function useCart(lang, t, onOpenCart) {
  const [cart, setCart] = useSaved('ln-cart', []);
  const [orders, setOrders] = useSaved('ln-orders', []);
  const [checkout, setCheckout] = useState(false);
  const [method, setMethod] = useState('cod');
  const [message, setMessage] = useState('');
  const count = cart.reduce((total, item) => total + item.qty, 0);
  const subtotal = cart.reduce((total, item) => total + item.price * item.qty, 0);
  const shipping = subtotal >= 2000 || !subtotal ? 0 : 80;

  const add = (product, size, color) => {
    const key = product.id + '|' + size + '|' + color;
    setCart(previousCart => {
      if (previousCart.some(item => item.key === key)) {
        return previousCart.map(item => item.key === key ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...previousCart, {
        key,
        id: product.id,
        name_en: product.name_en,
        name_ar: product.name_ar,
        image: product.image,
        price: product.price,
        size,
        color,
        qty: 1,
      }];
    });
    onOpenCart();
    setCheckout(false);
  };

  const updateQty = (key, delta) => {
    setCart(previousCart => previousCart
      .map(item => item.key === key ? { ...item, qty: item.qty + delta } : item)
      .filter(item => item.qty > 0));
  };

  const submitOrder = event => {
    event.preventDefault();
    if (method === 'card') {
      setMessage(lang === 'ar'
        ? 'الدفع بالبطاقة غير متاح في النسخة التجريبية. اختاري الدفع عند الاستلام.'
        : 'Card payments are not connected. Select cash on delivery for a demo order.');
      return;
    }
    const form = new FormData(event.currentTarget);
    const order = {
      id: Date.now(),
      name: form.get('name'),
      phone: form.get('phone'),
      address: form.get('address'),
      items: cart,
      total: subtotal + shipping,
      method,
      date: new Date().toISOString(),
    };
    setOrders(old => [order, ...old]);
    setCart([]);
    setCheckout(false);
    setMessage(t.success);
  };
  const backToCart = () => {
    setCheckout(false);
    setMessage('');
  };
  const startCheckout = () => setCheckout(true);
  const openCart = () => {
    onOpenCart();
    backToCart();
  };
  return {
    cart, orders, checkout, method, setMethod, message, count, subtotal, shipping,
    add, updateQty, submitOrder, openCart, startCheckout, backToCart,
  };
}
