import React, { useState } from 'react';
import { Globe, Heart, Menu, ShoppingBag, X } from 'lucide-react';

export default function Header({ t, lang, setLang, count, onCart, onSaved, onAdmin }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const Toggle = open ? X : Menu;
  return (
    <>
      <div className="announcement" dir="ltr">L&N STUDIO · CONTEMPORARY ESSENTIALS · EGYPT</div>
      <header className="header" onKeyDown={e => {
        if (open && e.key === 'Escape') {
          close();
          e.currentTarget.querySelector('.menu-toggle').focus();
        }
      }} onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}>
        <button className="menu-toggle" aria-label="Menu" aria-expanded={open}
          aria-controls="main-nav" onClick={() => setOpen(!open)}>
          <Toggle />
        </button>
        <nav id="main-nav" className={open ? 'is-open' : ''} onClick={close}>
          <a href="#collection">{t.products}</a>
          <a href="#story">{lang === 'ar' ? 'قصتنا' : 'Our story'}</a>
          <button onClick={onAdmin}>{t.admin}</button>
        </nav>
        <a className="logo" dir="ltr" href="#" onClick={close}>L<span>&</span>N<span className="logo-sub">STUDIO</span></a>
        <div className="head-actions" onClick={close}>
          <button aria-label="Change language" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>
            <Globe size={18} /><span>{lang === 'en' ? 'العربية' : 'English'}</span>
          </button>
          <button aria-label="Favorites" onClick={onSaved}><Heart size={21} /></button>
          <button className="bag-btn" onClick={onCart} aria-label={`Shopping cart (${count})`}>
            <ShoppingBag size={21} />
            <span>{count}</span>
          </button>
        </div>
      </header>
    </>
  );
}
