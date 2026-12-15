import React, { useState } from 'react';
import { Heart, Plus } from 'lucide-react';
import { money } from '../utils/productDisplay.js';
import { productSizes } from '../utils/inventory.js';
import { productColors, productImages } from '../utils/productMedia.js';
import ProductGallery from './ProductGallery.jsx';
import ColorSwatches from './ColorSwatches.jsx';
import useViewportReveal from '../hooks/useViewportReveal.js';

export default function ProductCard({ product, t, lang, onView, onAdd, canAdd, getStock, fav, onFav }) {
  const cardRef = useViewportReveal();
  const [defaultSize] = productSizes(product);
  const colors = productColors(product);
  const [color, setColor] = useState(colors[0]);
  const name = lang === 'ar' ? product.name_ar : product.name_en;
  const defaultStock = getStock(product, defaultSize, color);
  const canQuickAdd = canAdd(product, defaultSize, color);
  const openProduct = () => onView(product, color);

  return (
    <article ref={cardRef} className="product">
      <ProductGallery images={productImages(product, color)} name={name} t={t} rtl={lang === 'ar'} onOpen={openProduct}>
        {product.oldPrice && <span className="sale-tag">SALE · {Math.round((1 - product.price / product.oldPrice) * 100)}% OFF</span>}
        <button className={'heart ' + (fav ? 'active' : '')} onClick={() => onFav(product.id)} aria-label="Toggle favorite">
          <Heart size={19} fill={fav ? 'currentColor' : 'none'} />
        </button>
      </ProductGallery>
      <div className="product-info">
        <div className="category">{product.category}{product.rating && ` · ★ ${product.rating}`}</div>
        <h3 onClick={openProduct}>{name}</h3>
        <div className="price">
          <b>{money(product.price)}</b>
          {product.oldPrice && <del>{money(product.oldPrice)}</del>}
        </div>
        <ColorSwatches colors={colors} color={color} onChange={setColor} t={t} />
        <button className="add" disabled={!canQuickAdd} onClick={() => onAdd(product, defaultSize, color)}>
          {defaultStock === 0 ? `${defaultSize} · ${t.outOfStock}` : t.add}{' '}
          <Plus size={16} />
        </button>
      </div>
    </article>
  );
}
