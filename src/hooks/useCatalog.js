import { useState } from 'react';
import initialProducts from '../products.json';
import useSaved from './useSaved.js';

const sizes = ['All', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', 'One Size'];

export default function useCatalog(onProductCreated) {
  const [custom, setCustom] = useSaved('ln-products', []);
  const [favorites, setFavorites] = useSaved('ln-favs', []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [size, setSize] = useState('All');
  const [sort, setSort] = useState('featured');
  const [onlyFav, setOnlyFav] = useState(false);
  const products = [...initialProducts, ...custom];
  const categories = ['All', ...new Set(products.map(p => p.category))];
  const searchTerm = query.toLowerCase();
  const filtered = products.filter(product => {
    const searchableText = [
      product.name_en, product.name_ar, product.category, ...(product.colors || []),
    ].join(' ').toLowerCase();

    return (category === 'All' || product.category === category)
      && (size === 'All' || product.sizes?.includes(size))
      && (!onlyFav || favorites.includes(product.id))
      && searchableText.includes(searchTerm);
  });

  if (sort === 'asc') filtered.sort((a, b) => a.price - b.price);
  if (sort === 'desc') filtered.sort((a, b) => b.price - a.price);
  if (sort === 'rating') filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));

  const toggleFav = id => {
    setFavorites(previous => previous.includes(id) ? previous.filter(savedId => savedId !== id) : [...previous, id]);
  };

  const createProduct = event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name')).trim();
    const price = Number(form.get('price'));
    if (!name || price <= 0) return;

    setCustom(previous => [...previous, {
      id: 'custom-' + Date.now(),
      name_en: name,
      name_ar: name,
      price,
      category: form.get('category'),
      image: form.get('image') || 'images/Classic White Tee.png',
      rating: 4.5,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Default'],
    }]);
    event.currentTarget.reset();
    onProductCreated();
  };
  const clearFilters = () => {
    setCategory('All');
    setSize('All');
    setQuery('');
    setOnlyFav(false);
  };
  const showSaved = () => {
    setOnlyFav(!onlyFav);
    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
  };
  return {
    categories, category, setCategory, query, setQuery, sizes, size, setSize, sort, setSort,
    onlyFav, setOnlyFav, filtered, favorites, toggleFav, showSaved, clearFilters, createProduct, products,
  };
}
