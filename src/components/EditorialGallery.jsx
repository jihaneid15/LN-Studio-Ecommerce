import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useGallery from '../hooks/useGallery.js';
import { productColors, productImages, supportingViews } from '../utils/productMedia.js';
import { img } from '../utils/productDisplay.js';
import CatalogImage from './CatalogImage.jsx';

// Dashboard images without a generated preview use the original file.
const previews = import.meta.glob('../assets/card-previews/*.webp', {
  eager: true, query: '?url', import: 'default',
});

function CardPhoto({ path, onFailure }) {
  const original = img(path);
  const preview = previews['../assets/card-previews/' + path.replace(/^images\//, '') + '.webp'];
  return (
    <CatalogImage path={path} preview={preview} alt="" loading="lazy" decoding="async" draggable={false}
      onLoad={({ currentTarget: photo }) => {
        photo.classList.toggle('wide-photo', photo.naturalWidth > photo.naturalHeight);
        photo.classList.add('photo-ready');
      }}
      onError={({ currentTarget: photo }) => {
        if (preview && photo.getAttribute('src') === preview) photo.src = original;
        else onFailure(path);
      }} />
  );
}

export default function EditorialGallery({ product, color, onColor, name, t, rtl, onOpen, children }) {
  const [failed, setFailed] = useState([]);
  const available = value => productImages(product, value).filter(path => !failed.includes(path));
  const views = productColors(product).flatMap(value =>
    available(value).map((path, index) => ({ path, color: value, index })));
  const images = available(color);
  const { index, select, move, hasMultiple, gestureHandlers } = useGallery(images, rtl);
  const current = images[index] && { path: images[index], color, index };
  const supports = current ? supportingViews(views, current) : [];
  const Previous = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;
  const label = view => [name, view.color, t.productView, view.index + 1].join(' ');
  const fail = path => setFailed(previous => [...previous, path]);

  return (
    <div className="editorial-grid" data-supports={supports.length}>
      <div className="editorial-main" {...gestureHandlers}>
        <button className="gallery-open" onClick={onOpen} aria-label={name}>
          {current ? <CardPhoto key={current.path} path={current.path} onFailure={fail} /> : name}
        </button>
        {hasMultiple && (
          <>
            <button className="gallery-arrow gallery-prev" aria-label={t.previousImage} onClick={() => move(-1)}>
              <Previous size={17} />
            </button>
            <button className="gallery-arrow gallery-next" aria-label={t.nextImage} onClick={() => move(1)}>
              <Next size={17} />
            </button>
            <span className="gallery-position" aria-live="polite">{label(current)} / {images.length}</span>
          </>
        )}
        {children}
      </div>
      {supports.map((view, slot) => (
        <button className="editorial-support" key={slot} aria-label={label(view)}
          onClick={() => {
            select(view.index, available(view.color));
            onColor(view.color);
          }}>
          <CardPhoto key={view.path} path={view.path} onFailure={fail} />
        </button>
      ))}
    </div>
  );
}
