import React from 'react';
import { X } from 'lucide-react';
import ProductManager from './ProductManager.jsx';
import CheckoutForm from './CheckoutForm.jsx';
import CartContents from './CartContents.jsx';

export default function StoreDrawer({ t, lang, panel, onClose, catalog, bag }) {
  const { categories, createProduct } = catalog;
  const {
    checkout, orders, method, setMethod, cart, subtotal, shipping, message,
    submitOrder, backToCart, startCheckout, updateQty,
  } = bag;

  return (
    <div className="overlay" onMouseDown={onClose}>
      <aside className="drawer" onMouseDown={e => e.stopPropagation()}>
        <div className="drawer-head">
          <h2>{panel === 'admin' ? t.admin : checkout ? t.checkout : t.cart}</h2>
          <button onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>
        {panel === 'admin' ? (
          <ProductManager t={t} categories={categories} orders={orders} createProduct={createProduct} />
        ) : checkout ? (
          <CheckoutForm
            t={t}
            method={method}
            setMethod={setMethod}
            cart={cart}
            subtotal={subtotal}
            shipping={shipping}
            message={message}
            submitOrder={submitOrder}
            onBack={backToCart}
          />
        ) : (
          <CartContents
            t={t}
            lang={lang}
            cart={cart}
            subtotal={subtotal}
            shipping={shipping}
            updateQty={updateQty}
            onCheckout={startCheckout}
          />
        )}
        {message && panel === 'cart' && <p className="message">{message}</p>}
      </aside>
    </div>
  );
}
