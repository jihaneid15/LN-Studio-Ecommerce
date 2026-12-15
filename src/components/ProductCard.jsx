import React from 'react';
import { Heart, Plus } from 'lucide-react';
import { img, money } from '../utils/productDisplay.js';

export default function ProductCard({ product, t, lang, onView, onAdd, fav, onFav }) {
  return (
    <article className="product">
      <div className="product-image" onClick={() => onView(product)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onView(product)}>
        <img src={img(product.image)} alt={lang === 'ar' ? product.name_ar : product.name_en} loading="lazy" />
        {product.oldPrice && <span className="sale-tag">SALE · {Math.round((1 - product.price / product.oldPrice) * 100)}% OFF</span>}
        <button className={'heart ' + (fav ? 'active' : '')} onClick={e => {
          e.stopPropagation();
          onFav(product.id);
        }} aria-label="Toggle favorite">
          <Heart size={19} fill={fav ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="product-info">
        <div className="category">{product.category} · ★ {product.rating || '4.5'}</div>
        <h3 onClick={() => onView(product)}>{lang === 'ar' ? product.name_ar : product.name_en}</h3>
        <div className="price">
          <b>{money(product.price)}</b>
          {product.oldPrice && <del>{money(product.oldPrice)}</del>}
        </div>
        <button className="add" onClick={() => onAdd(product, product.sizes?.[0] || 'One Size', product.colors?.[0] || 'Default')}>
          {t.add}{' '}
          <Plus size={16} />
        </button>
      </div>
    </article>
  );
}
