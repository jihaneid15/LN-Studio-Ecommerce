import { useEffect, useState } from 'react';
import initialProducts from '../products.json';
import useSaved from './useSaved.js';
import { readCatalog } from '../lib/catalog.js';
import { defaults } from '../lib/store.js';

const sizeOrder = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', 'One Size'];
const connected = Boolean(import.meta.env.VITE_SUPABASE_URL?.trim() ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim());

export default function useCatalog(onProductCreated) {
  const [remote, setRemote] = useState(connected ? null : { products: initialProducts });
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  function refresh() { setAttempt(n => n + 1); }
  useEffect(() => {
    if (!connected) return;
    const channel = typeof BroadcastChannel !== 'undefined' && new BroadcastChannel('ln-catalog');
    if (channel) channel.onmessage = refresh;
    const update = () => { if (!document.hidden) refresh(); };
    window.addEventListener('focus', update);
    const timer = setInterval(update, 60000);
    return () => {
      if (channel) channel.close();
      window.removeEventListener('focus', update);
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (!connected) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
      setFailed(true);
    }, 10000);
    async function load() {
      try {
        const { supabase } = await import('../lib/supabase.js');
        if (controller.signal.aborted) return;
        if (!supabase) throw new Error('Invalid catalog configuration');
        const [catalog, settings] = await Promise.all([
          readCatalog(supabase, controller.signal),
          supabase.from('store_settings').select('store_name,contact_email,contact_phone,shipping_fee,free_shipping_from')
            .eq('id', true).abortSignal(controller.signal).maybeSingle(),
        ]);
        if (!controller.signal.aborted) {
          setRemote({ ...catalog, settings: settings.data });
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        clearTimeout(timer);
      }
    }
    load();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);
  function retry() {
    setFailed(false);
    setAttempt(n => n + 1);
  }
  const [custom, setCustom] = useSaved('ln-products', []);
  const [favorites, setFavorites] = useSaved('ln-favs', []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [size, setSize] = useState('All');
  const [sort, setSort] = useState('featured');
  const [onlyFav, setOnlyFav] = useState(false);
  const base = remote?.products ?? [];
  const products = connected ? base : [...base, ...custom.filter(item => !base.some(p => p.id === item.id))];
  const available = new Set(products.flatMap(p => p.sizes));
  const sizes = ['All', ...sizeOrder.filter(size => available.has(size)),
    ...[...available].filter(size => size && !sizeOrder.includes(size))];
  const categories = ['All', ...new Set([...(remote?.categories ?? []), ...products.map(p => p.category)])];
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
    connected, settings: remote?.settings ?? defaults, ready: !connected || Boolean(remote?.settings), refresh,
    loading: !remote && !failed, failed, retry, categoryLabels: remote?.categoryLabels,
    categories, category, setCategory, query, setQuery, sizes, size, setSize, sort, setSort,
    onlyFav, setOnlyFav, filtered, favorites, toggleFav, showSaved, clearFilters, createProduct, products,
  };
}
