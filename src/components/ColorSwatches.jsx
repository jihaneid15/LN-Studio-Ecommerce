import React from 'react';
import { swatchColors } from '../utils/productMedia.js';

export default function ColorSwatches({ colors, color, onChange, t }) {
  if (colors.length < 2) return null;

  return (
    <div className="color-swatches">
      <span className="swatch-label" aria-live="polite">{t.color} · <strong>{color}</strong></span>
      <div className="swatch-options" role="group" aria-label={t.color}>
        {colors.map(value => (
          <button
            key={value}
            type="button"
            className="swatch"
            style={{ '--swatch-color': swatchColors[value] || '#e4dfd8' }}
            aria-label={value}
            aria-pressed={color === value}
            title={value}
            onClick={() => onChange(value)}
          />
        ))}
      </div>
    </div>
  );
}
