import React from 'react';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { money } from '../utils/productDisplay.js';
import CartItem from './CartItem.jsx';
import { bagQuantity } from '../utils/inventory.js';

export default function CartContents({ t, lang, cart, subtotal, shipping, updateQty, onCheckout, getCartStock, hasStockConflict }) {
  return (
    <>
      <div className="drawer-body">
        {hasStockConflict && <p className="note" role="status">{t.stockConflict}</p>}
        {cart.length ? cart.map(item => (
          <CartItem
            key={item.key}
            item={item}
            t={t}
            lang={lang}
            updateQty={updateQty}
            stock={getCartStock(item)}
            variantQuantity={bagQuantity(cart, item.id, item.size, item.color)}
          />
        )) : <div className="empty">
          <ShoppingBag size={40} />
          <p>{t.empty}</p>
        </div>}
      </div>
      {cart.length > 0 && <div className="drawer-footer">
        <div className="totals">
          <div>
            {t.subtotal}
            <b>{money(subtotal)}</b>
          </div>
          <div>
            {t.shipping}
            <b>{shipping ? money(shipping) : 'FREE'}</b>
          </div>
          <div className="grand">
            {t.total}
            <b>{money(subtotal + shipping)}</b>
          </div>
        </div>
        <button className="primary" onClick={onCheckout}>
          {t.checkout}{' '}
          <ArrowRight size={18} />
        </button>
      </div>}
    </>
  );
}
