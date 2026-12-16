import React from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { money } from '../utils/productDisplay.js';
import CatalogImage from './CatalogImage.jsx';
import StockStatus from './StockStatus.jsx';

export default function CartItem({ item, t, lang, updateQty, stock, variantQuantity }) {
  return (
    <div className="cart-item">
      <CatalogImage path={item.image} alt={item.name_en} />
      <div>
        <h3>{lang === 'ar' ? item.name_ar : item.name_en}</h3>
        <small>{item.size} · {item.color}</small>
        <b>{money(item.price * item.qty)}</b>
        {variantQuantity > stock && <StockStatus t={t} quantity={stock} />}
        <div className="qty">
          <button onClick={() => updateQty(item.key, -1)} aria-label="Decrease">
            <Minus size={15} />
          </button>
          {item.qty}
          <button disabled={variantQuantity >= stock} onClick={() => updateQty(item.key, 1)} aria-label="Increase">
            <Plus size={15} />
          </button>
          <button onClick={() => updateQty(item.key, -item.qty)} aria-label={t.remove}>
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
