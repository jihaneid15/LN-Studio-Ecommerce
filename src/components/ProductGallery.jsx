import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useGallery from '../hooks/useGallery.js';
import CatalogImage from './CatalogImage.jsx';

export default function ProductGallery({ images, name, t, rtl, thumbnails = false, onOpen, children }) {
  const { index, select, move, hasMultiple, gestureHandlers } = useGallery(images, rtl);
  const [loaded, setLoaded] = useState({ current: null, previous: null });
  const image = images[index];
  const isLoaded = loaded.current === image;
  const previousImage = isLoaded ? loaded.previous : loaded.current;
  const Previous = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;
  const imageLabel = position => `${t.productView} ${position + 1} / ${images.length}`;
  function reveal() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setLoaded(current => current.current === image
      ? current
      : { current: image, previous: reducedMotion ? null : current.current });
  }

  function finishFade() {
    setLoaded(current => current.current === image && current.previous
      ? { ...current, previous: null }
      : current);
  }

  return (
    <div className="product-gallery">
      <div
        className={`gallery-stage ${thumbnails ? 'detail-gallery-stage' : 'product-image'}`}
        {...gestureHandlers}
      >
        {image && (
          <CatalogImage
            key={image}
            className={`gallery-photo gallery-current${isLoaded ? ' gallery-loaded' : ''}${isLoaded && previousImage ? ' gallery-fade' : ''}`}
            path={image}
            alt={name}
            loading={thumbnails || loaded.current ? 'eager' : 'lazy'}
            draggable={false}
            onLoad={reveal}
            onError={reveal}
            onAnimationEnd={finishFade}
          />
        )}
        {previousImage && (
          <CatalogImage className="gallery-photo gallery-outgoing" path={previousImage} alt="" draggable={false} />
        )}
        {onOpen && <button type="button" className="gallery-open" onClick={onOpen} aria-label={name} />}
        {hasMultiple && (
          <>
            <button type="button" className="gallery-arrow gallery-prev" aria-label={t.previousImage} onClick={() => move(-1)}>
              <Previous size={18} />
            </button>
            <button type="button" className="gallery-arrow gallery-next" aria-label={t.nextImage} onClick={() => move(1)}>
              <Next size={18} />
            </button>
            <span className="gallery-position" aria-live="polite">{imageLabel(index)}</span>
          </>
        )}
        {children}
      </div>
      {thumbnails && hasMultiple && (
        <div className="thumbs">
          {images.map((path, position) => (
            <button key={path} type="button" aria-label={imageLabel(position)} aria-pressed={position === index} onClick={() => select(position)}>
              <CatalogImage path={path} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
