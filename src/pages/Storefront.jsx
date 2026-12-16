import React, { useState } from 'react';
import Header from '../components/Header.jsx';
import Hero from '../components/Hero.jsx';
import ProductCollection from '../components/ProductCollection.jsx';
import Story from '../components/Story.jsx';
import Footer from '../components/Footer.jsx';
import ProductDetails from '../components/ProductDetails.jsx';
import StoreDrawer from '../components/StoreDrawer.jsx';
import useSaved from '../hooks/useSaved.js';
import useCatalog from '../hooks/useCatalog.js';
import useCart from '../hooks/useCart.js';
import useInventory from '../hooks/useInventory.js';
import copy from '../utils/copy.js';

export default function Storefront() {
  const [lang, setLang] = useSaved('ln-lang', 'en');
  const [view, setView] = useState(null);
  const [panel, setPanel] = useState('');
  const closePanel = () => setPanel('');
  const catalog = useCatalog(closePanel);
  const t = lang === 'ar' && catalog.categoryLabels
    ? { ...copy.ar, categoryLabels: { ...copy.ar.categoryLabels, ...catalog.categoryLabels } }
    : copy[lang];
  const inventory = useInventory(catalog.products);
  const bag = useCart(lang, t, () => setPanel('cart'), inventory, catalog);
  const { count, openCart, add, canAdd } = bag;
  const { showSaved } = catalog;
  const selected = view && catalog.products.find(p => p.id === view.product.id);

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Header
        t={t}
        lang={lang}
        setLang={setLang}
        count={count}
        onCart={openCart}
        onSaved={showSaved}
        onAdmin={() => catalog.connected ? window.location.assign('/admin') : setPanel('admin')}
      />
      <main>
        <Hero t={t} />
        <ProductCollection
          t={t}
          lang={lang}
          catalog={catalog}
          openProduct={(product, color) => setView({ product, color })}
          add={add}
          canAdd={canAdd}
          getStock={inventory.getStock}
        />
        <Story t={t} lang={lang} />
      </main>
      <Footer t={t} lang={lang} catalog={catalog} onCart={openCart} />
      {selected && (
        <ProductDetails
          key={JSON.stringify([selected.id, selected.colors, selected.sizes])}
          view={selected}
          initialColor={selected.colors?.includes(view.color) ? view.color : undefined}
          lang={lang}
          t={t}
          add={add}
          canAdd={canAdd}
          getStock={inventory.getStock}
          onClose={() => setView(null)}
        />
      )}
      {panel && (
        <StoreDrawer t={t} lang={lang} panel={panel} onClose={closePanel} catalog={catalog} bag={bag} inventory={inventory} />
      )}
    </div>
  );
}
