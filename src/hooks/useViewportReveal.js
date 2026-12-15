import { useEffect, useRef } from 'react';

let observer;

function getObserver() {
  if (!observer) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        entry.target.classList.add('product-revealed');
      }
    }, { threshold: 0.08 });
  }
  return observer;
}

export default function useViewportReveal() {
  const ref = useRef(null);

  useEffect(() => {
    const card = ref.current;
    if (!card || !('IntersectionObserver' in window)
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const viewportObserver = getObserver();
    viewportObserver.observe(card);
    return () => viewportObserver.unobserve(card);
  }, []);

  return ref;
}
