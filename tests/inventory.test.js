import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { productColors, productImages } from '../src/utils/productMedia.js';
import {
  DEFAULT_STOCK, bagQuantity, cartFitsStock, confirmOrder, isStockQuantity,
  productSizes, stockFor, variantKey,
} from '../src/utils/inventory.js';

const products = JSON.parse(readFileSync(new URL('../src/products.json', import.meta.url), 'utf8'));
const product = { id: 'dress', sizes: ['S', 'M'], colors: ['black', 'red'] };
const line = (color, qty, size = 'S') => ({ id: product.id, size, color, qty });
const key = variantKey(product.id, 'S', 'black');
const makeState = (cart, stock = {}) => ({ cart, stock, cartRevision: 7, orders: [{ id: 'legacy' }] });

test('all catalog sizes and legacy custom products start with stock, with zero kept after saving', () => {
  for (const item of [...products, { id: 'legacy-custom' }]) {
    for (const size of productSizes(item)) {
      for (const color of productColors(item)) {
        assert.equal(stockFor({}, item, size, color), DEFAULT_STOCK);
        assert.equal(stockFor({ [variantKey(item.id, size, color)]: 0 }, item, size, color), 0);
      }
    }
  }
  assert.equal(stockFor({}, product, 'XL', 'black'), 0);
  assert.equal(stockFor({}, product, 'S', 'unsupported'), 0);
  assert.equal(stockFor({}, undefined, 'S', 'black'), 0);
});

test('stock limits group duplicate lines by color and size', () => {
  const cart = [line('black', 2), line('red', 1), line('black', 2, 'M')];
  assert.equal(bagQuantity(cart, product.id, 'S', 'black'), 2);
  assert.equal(cartFitsStock(cart, { [key]: 2 }, [product]), true);
  assert.equal(cartFitsStock([...cart, line('black', 1)], { [key]: 2 }, [product]), false);
  assert.equal(cartFitsStock([line('black', 0)], {}, [product]), false);
  assert.equal(cartFitsStock([line('black', 1, 'XL')], {}, [product]), false);
});

test('legacy counts remain on the original color until that variant is updated', () => {
  const oldKey = variantKey(product.id, 'S');
  const stock = { [oldKey]: 2 };
  assert.equal(stockFor(stock, product, 'S', 'black'), 2);
  assert.equal(stockFor(stock, product, 'S', 'red'), DEFAULT_STOCK);
  assert.equal(stockFor({ ...stock, [key]: 0 }, product, 'S', 'black'), 0);
  const next = confirmOrder(makeState([line('black', 1), line('red', 2)], stock), [product], {}, 7);
  const reloaded = JSON.parse(JSON.stringify(next));
  assert.equal(reloaded.stock[oldKey], 2);
  assert.equal(stockFor(reloaded.stock, product, 'S', 'black'), 1);
  assert.equal(stockFor(reloaded.stock, product, 'S', 'red'), DEFAULT_STOCK - 2);
});

test('successful checkout deducts each variant once, preserves history, and rejects a replay', () => {
  const state = makeState([line('black', 2), line('red', 1), line('red', 1, 'M')], { [key]: 2 });
  const next = confirmOrder(state, [product], { id: 'new' }, 7);
  assert.equal(next.stock[key], 0);
  assert.equal(next.stock[variantKey(product.id, 'S', 'red')], DEFAULT_STOCK - 1);
  assert.equal(next.stock[variantKey(product.id, 'M', 'red')], DEFAULT_STOCK - 1);
  assert.deepEqual(next.orders, [{ id: 'new', items: state.cart }, { id: 'legacy' }]);
  assert.deepEqual(next.cart, []);
  assert.deepEqual(confirmOrder(next, [product], { id: 'duplicate' }, 7), { error: 'cartChanged' });
  assert.equal(state.stock[key], 2);
});

test('galleries use only the selected color images or the original shared gallery', () => {
  const dress = products.find(item => item.id === 'd3');
  const bag = products.find(item => item.id === 'bNew1');
  assert.equal(productImages(dress, 'Yellow').length, 7);
  assert.deepEqual(productImages(dress, 'Baby Blue'), ['images/babyblue_dress_1.webp']);
  assert.deepEqual(productImages(bag, 'Brown'), ['images/structured-bag-brown-front.png']);
  const shared = products.find(item => item.id === 'bNew2');
  assert.deepEqual(productImages(shared, 'Chocolate'), [shared.image]);
  for (const item of products) {
    for (const color of productColors(item)) {
      for (const path of productImages(item, color)) {
        assert.doesNotThrow(() => readFileSync(new URL('../public/' + path, import.meta.url)));
      }
    }
  }
});

test('new cream variants do not inherit old black or beige quantities', () => {
  const bag = products.find(item => item.id === 'bNew1');
  const pants = products.find(item => item.id === 'c2');
  const stock = {
    [variantKey(bag.id, 'One Size')]: 0,
    [variantKey(pants.id, 'M')]: 3,
    [variantKey(pants.id, 'M', 'Beige')]: 2,
  };
  assert.equal(stockFor(stock, bag, 'One Size', 'Black'), 0);
  assert.equal(stockFor(stock, bag, 'One Size', 'Cream'), 10);
  assert.equal(stockFor(stock, pants, 'M', 'Cream'), 10);
});

test('the suit is one product with five color-specific photos and fifteen stock variants', () => {
  const suit = products.find(item => item.id === 'ivory-double-breasted-suit');
  assert.equal(suit.price, 2850);
  assert.deepEqual(productSizes(suit), ['XS', 'S', 'M', 'L', 'XL']);
  assert.deepEqual(productColors(suit), ['Ivory', 'Baby Blue', 'Burgundy']);
  assert.deepEqual(productImages(suit, 'Ivory'), [
    'images/ivory-suit-front.png', 'images/ivory-suit-back.png', 'images/ivory-suit-detail.png',
  ]);
  assert.deepEqual(productImages(suit, 'Baby Blue'), ['images/babyblue-suit-front.png']);
  assert.deepEqual(productImages(suit, 'Burgundy'), ['images/burgundy-suit-front.png']);
  const stock = { [variantKey(suit.id, 'XS', 'Burgundy')]: 0 };
  assert.equal(stockFor(stock, suit, 'XS', 'Burgundy'), 0);
  assert.equal(stockFor(stock, suit, 'XS', 'Ivory'), DEFAULT_STOCK);
  assert.equal(stockFor(stock, suit, 'S', 'Burgundy'), DEFAULT_STOCK);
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
