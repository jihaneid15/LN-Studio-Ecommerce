import test from 'node:test';
import assert from 'node:assert/strict';
import { supportingViews } from '../src/utils/productMedia.js';

const front = { path: 'front', color: 'Ivory', index: 0 };
const side = { path: 'side', color: 'Ivory', index: 1 };
const black = { path: 'black', color: 'Black', index: 0 };
const navy = { path: 'navy', color: 'Navy', index: 0 };

test('a single photo shared by color options stays a single photo', () => {
  assert.deepEqual(supportingViews([front, { ...front, color: 'White' }], front), []);
});

test('supporting views prefer the chosen color and exclude the primary photo', () => {
  assert.deepEqual(supportingViews([black, front, side, navy], side), [front, black]);
  assert.deepEqual(supportingViews([front, side], front), [side]);
});

test('show distinct alternate color fronts before extra views of those colors', () => {
  assert.deepEqual(supportingViews([front, side, black, navy], black), [front, navy]);
});
