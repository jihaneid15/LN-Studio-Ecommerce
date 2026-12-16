import React from 'react';
import { X } from 'lucide-react';
import ProductManager from './ProductManager.jsx';
import CheckoutForm from './CheckoutForm.jsx';
import CartContents from './CartContents.jsx';
import CatalogStatus from './CatalogStatus.jsx';

export default function StoreDrawer({ t, lang, panel, onClose, catalog, bag, inventory }) {
  const { categories, createProduct } = catalog;
  const {
    checkout, orders, method, setMethod, cart, subtotal, shipping, message,
    submitOrder, backToCart, startCheckout, updateQty, getCartStock, hasStockConflict, submitting,
  } = bag;

  return (
    <div className="overlay" onMouseDown={submitting ? undefined : onClose}>
      <aside className="drawer" onMouseDown={e => e.stopPropagation()}>
        <div className="drawer-head">
          <h2>{panel === 'admin' ? t.admin : checkout ? t.checkout : t.cart}</h2>
          <button disabled={submitting} onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>
        {catalog.loading || catalog.failed ? <CatalogStatus catalog={catalog} t={t} /> : panel === 'admin' ? (
          <ProductManager t={t} lang={lang} categories={categories} orders={orders} createProduct={createProduct} inventory={inventory} />
        ) : checkout ? (
          <CheckoutForm
            connected={catalog.connected}
            t={t}
            method={method}
            setMethod={setMethod}
            cart={cart}
            subtotal={subtotal}
            shipping={shipping}
            message={message}
            submitOrder={submitOrder}
            submitting={submitting}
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
            getCartStock={getCartStock}
            hasStockConflict={hasStockConflict}
            onCheckout={startCheckout}
          />
        )}
        {message && panel === 'cart' && !checkout && <p className="message" role="status">{message}</p>}
      </aside>
    </div>
  );
}
