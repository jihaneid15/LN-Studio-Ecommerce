import React, { useEffect, useState } from 'react';
import { img } from '../utils/productDisplay.js';

// Keep stable object paths in saved carts. Fetch private bytes under the caller's RLS.
export default function CatalogImage({ path, client, preview, ...props }) {
  const [result, setResult] = useState(null);
  const stored = path.startsWith('storage/');
  useEffect(() => {
    if (!stored) return;
    let cancelled = false, url;
    async function load() {
      try {
        const api = client ?? (await import('../lib/supabase.js')).supabase;
        const { data, error } = await api.storage.from('product-images').download(path.slice(8));
        if (error) throw error;
        if (!cancelled) {
          url = URL.createObjectURL(data);
          setResult({ path, url });
        }
      } catch {
        if (!cancelled) setResult({ path, url: null });
      }
    }
    load();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [stored, path, client]);
  if (!stored) return <img {...props} src={preview || img(path)} />;
  if (result?.path === path && !result.url) return <span role="img" aria-label="Image unavailable">—</span>;
  return <img {...props} src={result?.path === path ? result.url : undefined} />;
}
