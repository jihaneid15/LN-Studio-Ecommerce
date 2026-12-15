import React from 'react';
import { ArrowRight } from 'lucide-react';
import HeroCarousel from './HeroCarousel.jsx';

const looks = [
  { src: '/images/hero-burgundy', alt: 'Burgundy double-breasted suit' },
  { src: '/images/hero-ivory', alt: 'Ivory suit with wide-leg trousers' },
  { src: '/images/hero-babyblue', alt: 'Powder blue tailored suit' },
];

export default function Hero({ t }) {
  const [first, last] = t.hero.split(/(?<=[,،]) /);
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow" dir="ltr">THE NEW EDIT · 2026</span>
          <h1>{first} <em>{last}</em></h1>
          <p>{t.subtitle}</p>
          <a href="#collection" className="primary">{t.discover}<ArrowRight size={20} /></a>
        </div>
        <HeroCarousel slides={looks} />
      </section>
      <section className="perks">
        <span>Timeless essentials</span>
        <span>Thoughtfully curated</span>
        <span>Delivered in Egypt</span>
      </section>
    </>
  );
}
