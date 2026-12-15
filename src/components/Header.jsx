import React from 'react';
import { Globe, Heart, Package, ShoppingBag } from 'lucide-react';

export default function Header({ t, lang, setLang, count, onCart, onSaved, onAdmin }) {
  return (
    <>
      <div className="announcement">L&N STUDIO · CONTEMPORARY ESSENTIALS · EGYPT</div>
      <header className="header">
        <a className="logo" href="#">L<span>&</span>N<span className="logo-sub">STUDIO</span></a>
        <nav>
          <a href="#collection">{t.products}</a>
          <a href="#story">Our story</a>
          <button onClick={onAdmin}>{t.admin}</button>
        </nav>
        <div className="head-actions">
          <button className="mobile-manager" aria-label={t.admin} onClick={onAdmin}>
            <Package size={19} />
          </button>
          <button aria-label="Change language" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>
            <Globe size={19} />{' '}
            {lang === 'en' ? 'العربية' : 'English'}
          </button>
          <button aria-label="Favorites" onClick={onSaved}>
            <Heart size={20} />
          </button>
          <button className="bag-btn" onClick={onCart} aria-label="Shopping cart">
            <ShoppingBag size={20} />
            <span>{count}</span>
          </button>
        </div>
      </header>
    </>
  );
}
