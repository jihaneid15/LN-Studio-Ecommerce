import React from 'react';

export default function Story({ t }) {
  return (
    <section id="story" className="story">
      <span className="eyebrow">THE L&N PHILOSOPHY</span>
      <h2>Less noise. More style.</h2>
      <p>Considered pieces for the moments that matter. A modern wardrobe built around comfort, confidence, and effortless style.</p>
      <a href="#collection">{t.shop} →</a>
    </section>
  );
}
