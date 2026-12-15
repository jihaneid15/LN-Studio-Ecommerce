import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_STOCK, bagQuantity, cartFitsStock, confirmOrder, isStockQuantity,
  productSizes, stockFor, variantKey,
} from '../src/utils/inventory.js';

const products = JSON.parse(readFileSync(new URL('../src/products.json', import.meta.url), 'utf8'));
const product = { id: 'dress', sizes: ['S', 'M'] };
const line = (color, qty, size = 'S') => ({ id: product.id, size, color, qty });
const key = variantKey(product.id, 'S');
const makeState = (cart, stock = {}) => ({ cart, stock, cartRevision: 7, orders: [{ id: 'legacy' }] });

test('all catalog sizes and legacy custom products start with stock, with zero kept after saving', () => {
  for (const item of [...products, { id: 'legacy-custom' }]) {
    for (const size of productSizes(item)) {
      assert.equal(stockFor({}, item, size), DEFAULT_STOCK);
      assert.equal(stockFor({ [variantKey(item.id, size)]: 0 }, item, size), 0);
    }
  }
  assert.equal(stockFor({}, product, 'XL'), 0);
  assert.equal(stockFor({}, undefined, 'S'), 0);
});

test('stock limits aggregate colors and keep sizes independent', () => {
  const cart = [line('black', 2), line('red', 1), line('black', 2, 'M')];
  assert.equal(bagQuantity(cart, product.id, 'S'), 3);
  assert.equal(cartFitsStock(cart, { [key]: 3 }, [product]), true);
  assert.equal(cartFitsStock(cart, { [key]: 2 }, [product]), false);
  assert.equal(cartFitsStock([line('black', 0)], {}, [product]), false);
  assert.equal(cartFitsStock([line('black', 1, 'XL')], {}, [product]), false);
});

test('successful checkout deducts each variant once, preserves history, and rejects a replay', () => {
  const state = makeState([line('black', 2), line('red', 1), line('red', 1, 'M')], { [key]: 3 });
  const next = confirmOrder(state, [product], { id: 'new' }, 7);
  assert.equal(next.stock[key], 0);
  assert.equal(next.stock[variantKey(product.id, 'M')], DEFAULT_STOCK - 1);
  assert.deepEqual(next.orders, [{ id: 'new', items: state.cart }, { id: 'legacy' }]);
  assert.deepEqual(next.cart, []);
  assert.deepEqual(confirmOrder(next, [product], { id: 'duplicate' }, 7), { error: 'cartChanged' });
  assert.equal(state.stock[key], 3);
});

test('checkout rejects changed bags and reduced or removed stock without making changes', () => {
  const state = makeState([line('black', 2)], { [key]: 1 });
  assert.deepEqual(confirmOrder(state, [product], {}, 6), { error: 'cartChanged' });
  assert.deepEqual(confirmOrder(state, [product], {}, 7), { error: 'stockConflict' });
  assert.deepEqual(confirmOrder(state, [], {}, 7), { error: 'stockConflict' });
  assert.equal(state.stock[key], 1);
  assert.equal(state.cart[0].qty, 2);
  assert.equal(state.orders.length, 1);
});

test('stock adjustments accept only nonnegative safe integers', () => {
  for (const value of [0, 3, Number.MAX_SAFE_INTEGER]) assert.equal(isStockQuantity(value), true);
  for (const value of [-1, 1.5, '2', Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(isStockQuantity(value), false);
  }
});
