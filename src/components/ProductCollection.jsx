import React from 'react';
import CollectionFilters from './CollectionFilters.jsx';
import ProductCard from './ProductCard.jsx';
import CatalogStatus from './CatalogStatus.jsx';
import './Collection.css';

export default function ProductCollection({ t, lang, catalog, openProduct, add, canAdd, getStock }) {
  const {
    onlyFav, filtered, favorites, toggleFav, categories, category, setCategory,
    query, setQuery, sizes, size, setSize, sort, setSort, clearFilters,
  } = catalog;

  return (
    <section id="collection" className="collection">
      <div className="section-top">
        <div>
          <span className="eyebrow">{t.collectionEdit}</span>
          <h2>{onlyFav ? t.favorites : t.products}</h2>
        </div>
        {!catalog.loading && !catalog.failed &&
          <p role="status">{filtered.length} {filtered.length === 1 ? t.piece : t.pieces}</p>}
      </div>
      <CollectionFilters
        t={t}
        categories={categories}
        category={category}
        setCategory={setCategory}
        query={query}
        setQuery={setQuery}
        sizes={sizes}
        size={size}
        setSize={setSize}
        sort={sort}
        setSort={setSort}
        clearFilters={clearFilters}
      />
      {catalog.loading || catalog.failed ? <CatalogStatus catalog={catalog} t={t} /> : filtered.length ? (
        <div className="products">
          {filtered.map(product => (
            <ProductCard
              key={JSON.stringify([product.id, product.colors])}
              product={product}
              t={t}
              lang={lang}
              onView={openProduct}
              onAdd={add}
              canAdd={canAdd}
              getStock={getStock}
              fav={favorites.includes(product.id)}
              onFav={toggleFav}
            />
          ))}
        </div>
      ) : <p className="empty">{t.no}</p>}
    </section>
  );
}
