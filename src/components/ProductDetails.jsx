import React, { useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { img, money } from '../utils/productDisplay.js';

export default function ProductDetails({ view, lang, t, add, onClose }) {
  const [detailSize, setDetailSize] = useState(view.sizes?.[0] || 'One Size');
  const [detailColor, setDetailColor] = useState(view.colors?.[0] || 'Default');
  const [detailImage, setDetailImage] = useState(view.image);
  const images = view.colorImages?.[detailColor] || view.images || [];

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="detail modal" onMouseDown={e => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Close">
          <X />
        </button>
        <div>
          <img className="detail-main" src={img(detailImage)} alt={view.name_en} />
          {images.length > 1 && <div className="thumbs">
            {images.map((path, i) => <button key={i} onClick={() => setDetailImage(path)}>
              <img src={img(path)} alt={'Product view ' + (i + 1)} />
            </button>)}
          </div>}
        </div>
        <div className="detail-copy">
          <span className="eyebrow">{view.category} · ★ {view.rating}</span>
          <h2>{lang === 'ar' ? view.name_ar : view.name_en}</h2>
          <h3>{money(view.price)}</h3>
          <label>
            {t.size}
            <select value={detailSize} onChange={e => setDetailSize(e.target.value)}>
              {(view.sizes || ['One Size']).map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>Color<select value={detailColor} onChange={e => {
            setDetailColor(e.target.value);
            setDetailImage(view.colorImages?.[e.target.value]?.[0] || view.image);
          }}>
            {(view.colors || ['Default']).map(c => <option key={c}>{c}</option>)}
          </select></label>
          <button className="primary" onClick={() => {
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
