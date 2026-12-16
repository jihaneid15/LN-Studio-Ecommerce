import React, { useId, useState } from 'react';
import { ArrowRight, Facebook, Instagram, Plus } from 'lucide-react';
import Wordmark from './Wordmark.jsx';
import './Footer.css';

function Newsletter({ ar }) {
  const endpoint = import.meta.env.VITE_NEWSLETTER_URL;
  const [attempted, setAttempted] = useState(false);
  const label = ar ? 'البريد الإلكتروني' : 'Email address';
  return (
    <form className="newsletter" method="post" action={endpoint}
      onSubmit={event => {
        if (!endpoint) {
          event.preventDefault();
          setAttempted(true);
        }
      }}>
      <h2>{ar ? 'رسائل من الاستوديو' : 'Letters from L&N'}</h2>
      <p>{ar ? 'تعرّفي على أحدث القطع واختيارات الاستوديو.' : 'New arrivals and seasonal edits from the studio.'}</p>
      <div>
        <input name="email" type="email" autoComplete="email" required pattern=".+@.+[.].+"
          aria-label={label} placeholder={label} aria-describedby="newsletter-status" />
        <button aria-label={ar ? 'اشتركي' : 'Subscribe'}><ArrowRight size={21} /></button>
      </div>
      <small id="newsletter-status" role="status">
        {!endpoint && (attempted
          ? (ar ? 'لم يتم إرسال بريدك أو حفظه.' : 'Subscriptions unavailable. Your email was not sent or saved.')
          : (ar ? 'الاشتراك غير متاح حالياً.' : 'Subscriptions are currently unavailable.'))}
      </small>
    </form>
  );
}

function FooterGroup({ title, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section className="footer-group">
      <h2>
        <span>{title}</span>
        <button aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {title}<Plus size={16} />
        </button>
      </h2>
      <div id={id} className={open ? 'expanded' : ''}>{children}</div>
    </section>
  );
}

function SocialIcons() {
  return (
    <div className="social-icons" dir="ltr">
      <Instagram role="img" aria-label="Instagram" />
      <Facebook role="img" aria-label="Facebook" />
      <svg role="img" aria-label="TikTok" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinejoin="round">
        <path d="M13 3h3a5 5 0 0 0 5 5v3a8 8 0 0 1-5-1.75V16a6 6 0 1 1-6-6v3a3 3 0 1 0 3 3Z" />
      </svg>
    </div>
  );
}

export default function Footer({ t, lang, catalog, onCart }) {
  const ar = lang === 'ar';
  function browse(category) {
    catalog.clearFilters();
    catalog.setCategory(category);
  }
  return (
    <footer className="studio-footer">
      <div className="footer-main">
        <Newsletter ar={ar} />
        <FooterGroup title={ar ? 'تسوّقي' : 'Shop'}>
          {catalog.categories.map(category => (
            <a key={category} href="#collection" onClick={() => browse(category)}>
              {category === 'All' ? t.all : t.categoryLabels?.[category] ?? category}
            </a>
          ))}
        </FooterGroup>
        <FooterGroup title={ar ? 'خدمة العملاء' : 'Customer Care'}>
          {catalog.settings.contact_email && <a href={'mailto:' + catalog.settings.contact_email}>{catalog.settings.contact_email}</a>}
          {catalog.settings.contact_phone && <a dir="ltr" href={'tel:' + catalog.settings.contact_phone}>{catalog.settings.contact_phone}</a>}
          <button onClick={onCart}>{t.cart}</button>
          <a href="#collection" onClick={() => {
            catalog.clearFilters();
            catalog.setOnlyFav(true);
          }}>{t.favorites}</a>
        </FooterGroup>
        <FooterGroup title={ar ? 'عن الاستوديو' : 'About'}>
          <a href="#story">{ar ? 'فلسفتنا' : 'Our philosophy'}</a>
          <a href="#top">{ar ? 'العودة للأعلى' : 'Back to top'} ↑</a>
        </FooterGroup>
      </div>
      <div className="footer-base">
        <Wordmark />
        <small dir="ltr">© {new Date().getFullYear()} {catalog.settings.store_name}</small>
        <SocialIcons />
      </div>
    </footer>
  );
}
