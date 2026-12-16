import test from 'node:test';
import assert from 'node:assert/strict';
import { readCatalog } from '../src/lib/catalog.js';
import { stockFor, variantKey } from '../src/utils/inventory.js';

function client(data, error = null) {
  return {
    from(table) { assert.equal(table, 'categories'); return this; },
    select() { return this; },
    eq() { return this; },
    order() { return this; },
    abortSignal() { return { data, error }; },
  };
}

test('preserves ordered galleries, shared images, prices and sparse variant stock', async () => {
  const { products: [product], categoryLabels } = await readCatalog(client([{
    name_en: 'Suits', name_ar: 'بدلات', products: [{
      id: 'sA', price: 2000, old_price: 2500,
      product_variants: [
        { color: 'Black', size: 'M', color_order: 1, size_order: 1, stock_quantity: 0 },
        { color: 'Blue', size: 'S', color_order: 0, size_order: 0, stock_quantity: 4 },
      ],
      product_images: [
        { color: null, image_path: 'shared', display_order: 0 },
        { color: 'Blue', image_path: 'back', display_order: 1 },
        { color: 'Blue', image_path: 'front', display_order: 0 },
      ],
    }],
  }]));
  assert.equal(categoryLabels.Suits, 'بدلات');
  assert.deepEqual(product.colors, ['Blue', 'Black']);
  assert.deepEqual(product.sizes, ['S', 'M']);
  assert.deepEqual(product.colorImages, { Blue: ['front', 'back'], Black: ['shared'] });
  assert.deepEqual([product.id, product.price, product.oldPrice], ['sA', 2000, 2500]);
  assert.equal(stockFor({}, product, 'S', 'Blue'), 4);
  assert.equal(stockFor({}, product, 'M', 'Black'), 0);
  assert.equal(stockFor({}, product, 'M', 'Blue'), 0);
  const key = variantKey('sA', 'S', 'Blue');
  assert.equal(stockFor({ [key]: 2 }, product, 'S', 'Blue'), 2);
  assert.equal(stockFor({ [key]: 9 }, product, 'S', 'Blue'), 4);
});

test('distinguishes an empty public catalog from a failed request', async () => {
  assert.deepEqual((await readCatalog(client([]))).products, []);
  await assert.rejects(readCatalog(client(null, {})), /Catalog request failed/);
});
