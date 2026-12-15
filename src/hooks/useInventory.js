import { useEffect, useState } from 'react';
import { isStockQuantity, productSizes, stockFor, variantKey } from '../utils/inventory.js';
import { productColors } from '../utils/productMedia.js';

const STORAGE_KEY = 'ln-inventory-store-v1';

function readLegacyList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function readState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved !== null) return JSON.parse(saved);
  return { stock: {}, cart: readLegacyList('ln-cart'), orders: readLegacyList('ln-orders'), cartRevision: 0 };
}

function loadState() {
  try {
    return readState();
  } catch {
    return { stock: {}, cart: readLegacyList('ln-cart'), orders: readLegacyList('ln-orders'), cartRevision: 0 };
  }
}

export default function useInventory(products) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    function sync(event) {
      if (event.key === STORAGE_KEY || event.key === null) setState(loadState());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  async function commit(change) {
    function write() {
      const current = readState();
      const next = change(current);
      if (next.error) {
        setState(current);
        return next.error;
      }
      // Save the order, stock and emptied cart in one write.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setState(next);
      return null;
    }

    try {
      return navigator.locks
        ? await navigator.locks.request(STORAGE_KEY, write)
        : write();
    } catch {
      return 'storageError';
    }
  }

  function updateStock(product, size, color, quantity, restock) {
    if (!productSizes(product).includes(size) || !productColors(product).includes(color)
        || !isStockQuantity(quantity) || (restock && quantity === 0)) {
      return Promise.resolve('invalidStock');
    }

    return commit(current => {
      const nextQuantity = restock ? stockFor(current.stock, product, size, color) + quantity : quantity;
      if (!isStockQuantity(nextQuantity)) return { error: 'invalidStock' };
      return { ...current, stock: { ...current.stock, [variantKey(product.id, size, color)]: nextQuantity } };
    });
  }

  return {
    products,
    state,
    commit,
    updateStock,
    getStock: (product, size, color) => stockFor(state.stock, product, size, color),
  };
}
