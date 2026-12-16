import React from 'react';
import { Search } from 'lucide-react';

export default function CollectionFilters({ t, categories, category, setCategory, query, setQuery, sizes, size, setSize, sort, setSort, clearFilters }) {
  return (
    <div className="filters">
      <div className="category-tabs">
        {categories.map(c => (
          <button key={c} className={category === c ? 'selected' : ''}
            aria-pressed={category === c} onClick={() => setCategory(c)}>
            {c === 'All' ? t.all : t.categoryLabels?.[c] ?? c}
          </button>
        ))}
      </div>
      <div className="filter-controls">
        <label className="search">
          <Search size={18} />
          <input type="search" aria-label={t.search} value={query} onChange={e => setQuery(e.target.value)} placeholder={t.search} />
        </label>
        <select aria-label={t.size} value={size} onChange={e => setSize(e.target.value)}>
          {sizes.map(s => <option key={s} value={s}>{s === 'All' ? t.allSizes : s}</option>)}
        </select>
        <select aria-label={t.sort} value={sort} onChange={e => setSort(e.target.value)}>
          {Object.entries(t.sortLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button className="clear" onClick={clearFilters}>{t.clear}</button>
      </div>
    </div>
  );
}
