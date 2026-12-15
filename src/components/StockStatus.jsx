import React from 'react';
import { LOW_STOCK_THRESHOLD } from '../utils/inventory.js';

export default function StockStatus({ quantity, t, atBagLimit = false }) {
  return (
    <p className="stock-status" role="status">
      {t.availableStock} {quantity}
      {quantity === 0 && <strong> · {t.outOfStock}</strong>}
      {quantity > 0 && quantity <= LOW_STOCK_THRESHOLD && <strong> · {t.lowStock}</strong>}
      {atBagLimit && <strong> · {t.inBagLimit}</strong>}
    </p>
  );
}
