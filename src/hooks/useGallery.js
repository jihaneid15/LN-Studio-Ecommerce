import { useRef, useState } from 'react';

const SWIPE_DISTANCE = 40;

export default function useGallery(images, rtl) {
  const imageSet = JSON.stringify(images);
  const [selection, setSelection] = useState({ imageSet, index: 0 });
  const index = selection.imageSet === imageSet ? selection.index : 0;
  const gesture = useRef(null);
  const swiped = useRef(false);
  const hasMultiple = images.length > 1;

  function move(step) {
    setSelection(current => {
      const currentIndex = current.imageSet === imageSet ? current.index : 0;
      return { imageSet, index: (currentIndex + step + images.length) % images.length };
    });
  }

  function onPointerDown(event) {
    swiped.current = false;
    if (!hasMultiple || event.pointerType === 'mouse' || !event.isPrimary
        || event.target.closest('.gallery-arrow, .heart')) return;

    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    gesture.current = null;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(x) < SWIPE_DISTANCE || Math.abs(x) <= Math.abs(y)) return;

    swiped.current = true;
    move((x < 0 ? 1 : -1) * (rtl ? -1 : 1));
  }

  function onClickCapture(event) {
    if (swiped.current && event.detail > 0) {
      swiped.current = false;
      event.stopPropagation();
      event.preventDefault();
    }
  }

  function onKeyDown(event) {
    if (!hasMultiple || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    move((event.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1));
  }

  return {
    index,
    select: (position, target = images) => setSelection({ imageSet: JSON.stringify(target), index: position }),
    move,
    hasMultiple,
    gestureHandlers: {
      onPointerDown,
      onPointerUp,
      onPointerCancel: () => { gesture.current = null; },
      onClickCapture,
      onKeyDown,
    },
  };
}
