import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';

export default function HeroCarousel({ slides }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const touch = useRef(null);
  const total = slides.length;
  const move = step => setIndex(i => (i + step + total) % total);

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { if (motion.matches) setPaused(true); };
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (paused || hovered) return;
    const timer = setTimeout(() => setIndex((index + 1) % total), 5000);
    return () => clearTimeout(timer);
  }, [index, total, paused, hovered]);

  function finishSwipe(event) {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - start.clientY))) {
      move(dx < 0 ? 1 : -1);
    }
  }

  return (
    <div className="lookbook" dir="ltr" role="region" aria-label="Featured looks"
      aria-roledescription="carousel"
      onPointerEnter={e => { if (e.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocus={e => { if (e.target.matches(':focus-visible')) setPaused(true); }}
      onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0] : null; }}
      onTouchEnd={finishSwipe}>
      {slides.map(({ src, alt }, i) => (
        <img key={src} alt={alt} aria-hidden={index !== i}
          src={src + '-1024.webp'} srcSet={`${src}-640.webp 640w, ${src}-1024.webp 1024w`}
          sizes="(max-width: 700px) 100vw, 52vw" draggable={false}
          fetchpriority={i === 0 ? 'high' : 'low'} decoding="async" />
      ))}
      <div className="look-controls">
        <button aria-label="Previous look" onClick={() => move(-1)}><ArrowLeft /></button>
        <div className="look-dots">
          {slides.map(({ src, alt }, i) => (
            <button key={src} aria-label={alt} aria-current={index === i}
              onClick={() => setIndex(i)} />
          ))}
        </div>
        <button aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
          onClick={() => setPaused(!paused)}>
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
        <button aria-label="Next look" onClick={() => move(1)}><ArrowRight /></button>
      </div>
    </div>
  );
}
