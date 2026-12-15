import React, { useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { money } from '../utils/productDisplay.js';
import { productSizes } from '../utils/inventory.js';
import { productColors, productImages } from '../utils/productMedia.js';
import StockStatus from './StockStatus.jsx';
import ProductGallery from './ProductGallery.jsx';
import ColorSwatches from './ColorSwatches.jsx';

export default function ProductDetails({ view, initialColor, lang, t, add, canAdd, getStock, onClose }) {
  const sizes = productSizes(view);
  const colors = productColors(view);
  const [detailSize, setDetailSize] = useState(sizes[0]);
  const [detailColor, setDetailColor] = useState(initialColor || colors[0]);
  const name = lang === 'ar' ? view.name_ar : view.name_en;
  const description = lang === 'ar' ? view.description_ar || view.description_en : view.description_en;
  const quantity = getStock(view, detailSize, detailColor);
  const canAddSelection = canAdd(view, detailSize, detailColor);

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="detail modal" onMouseDown={e => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Close">
          <X />
        </button>
        <ProductGallery images={productImages(view, detailColor)} name={name} t={t} rtl={lang === 'ar'} thumbnails />
        <div className="detail-copy">
          <span className="eyebrow">{view.category}{view.rating && ` · ★ ${view.rating}`}</span>
          <h2>{name}</h2>
          <h3>{money(view.price)}</h3>
          {description && <p className="product-description">{description}</p>}
          <label>
            {t.size}
            <select value={detailSize} onChange={e => setDetailSize(e.target.value)}>
              {sizes.map(size => (
                <option key={size} value={size}>
                  {size}{getStock(view, size, detailColor) === 0 ? ' · ' + t.outOfStock : ''}
                </option>
              ))}
            </select>
          </label>
          <ColorSwatches colors={colors} color={detailColor} onChange={setDetailColor} t={t} />
          {colors.length === 1 && colors[0] !== 'Default' && <span className="swatch-label">{t.color} · <strong>{detailColor}</strong></span>}
          <StockStatus t={t} quantity={quantity} atBagLimit={quantity > 0 && !canAddSelection} />
          <button className="primary" disabled={!canAddSelection} onClick={() => {
            add(view, detailSize, detailColor);
            onClose();
          }}>
            {t.add}{' '}
            <ShoppingBag size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
