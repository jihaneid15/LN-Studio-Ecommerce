import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function Story({ t, lang }) {
  const ar = lang === 'ar';
  return (
    <section id="story" className="story" aria-labelledby="story-title">
      <span className="eyebrow">{ar ? 'فلسفتنا' : 'THE L&N PHILOSOPHY'}</span>
      <h2 id="story-title">
        {ar ? 'تفاصيل أقل.' : 'Less noise.'} <em>{ar ? 'أناقة أكثر.' : 'More style.'}</em>
      </h2>
      <p>{ar
        ? 'قطع مختارة بعناية لترافقك كل يوم، تجمع بين الراحة والثقة والأناقة البسيطة.'
        : 'Considered pieces for the moments that matter. A modern wardrobe built around comfort, confidence, and effortless style.'}</p>
      <a href="#collection">{t.shop} <ArrowRight size={17} /></a>
    </section>
  );
}
