import React from 'react';

export default function CatalogStatus({ catalog, t }) {
  if (catalog.loading) return <p className="empty" role="status">{t.loadingCatalog}</p>;
  return (
    <div className="empty">
      <p role="alert">{t.catalogError}</p>
      <button className="primary" onClick={catalog.retry}>{t.retryCatalog}</button>
    </div>
  );
}
