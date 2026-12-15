import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function Hero({ t }) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">THE NEW EDIT · 2026</span>
          <h1>{t.hero}</h1>
          <p>{t.subtitle}</p>
          <a href="#collection" className="primary">
            {t.discover}
            <ArrowRight size={18} />
          </a>
          <div className="hero-foot">ELEVATED ESSENTIALS <span>—</span> MADE FOR EVERY DAY</div>
        </div>
        <div className="hero-photo">
          <img src="/images/Oversized Blazer Set.png" alt="Modern oversized blazer fashion" />
        </div>
      </section>
      <section className="perks">
        <span>✦ Timeless essentials</span>
        <span>✦ Thoughtfully curated</span>
        <span>✦ Delivered in Egypt</span>
      </section>
    </>
  );
}
