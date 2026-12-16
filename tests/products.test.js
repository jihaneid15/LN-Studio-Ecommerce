import test from 'node:test';
import assert from 'node:assert/strict';
import { editProduct, matches, newImage, payload, saveProduct } from '../src/admin/products.js';

const categories = [{id:'a',is_active:true}];
const product = {
  id:'sA', updated_at:'2026-01-01', name_en:'Suit', name_ar:'بدلة', category_id:'a',
  price:2500, old_price:2900, is_active:true,
  product_variants: [{id:'1',size:'S',color:'Blue',stock_quantity:0,is_active:true}],
  product_images: [{id:'photo',color:null,image_path:'images/front.png',is_active:true}],
};
const edit = () => editProduct(product,categories);

test('product search includes both languages, exact category and mixed case IDs', () => {
  assert.ok(matches(product,'بدلة','a'));
  assert.ok(matches(product,'SA',''));
  assert.ok(!matches(product,'suit','b'));
});

test('editing preserves identifiers, original price, zero stock and gallery paths', () => {
  const item = payload(edit(),categories);
  assert.equal(item.id,'sA');
  assert.equal(item.old_price,2900);
  assert.equal(item.variants[0].stock_quantity,0);
  assert.equal(item.images[0].image_path,'images/front.png');
  assert.equal(item.status,'published');
});

test('new products start as drafts and publishing requires complete galleries', () => {
  assert.equal(editProduct(null,categories).status,'draft');
  const f=edit();
  f.images=[];
  assert.throws(()=>payload(f,categories),/image/);
  f.status='draft';
  assert.equal(payload(f,categories).images.length,0);
  f.variants.push(f.variants[0]);
  assert.throws(()=>payload(f,categories),/unique/);
});

test('invalid stock, prices and files are rejected before upload', () => {
  const f=edit();
  f.variants[0]={...f.variants[0], stock_quantity:-1};
  assert.throws(()=>payload(f,categories),/stock/);
  assert.throws(()=>payload({...edit(),old_price:1},categories),/price/);
  assert.throws(()=>newImage({type:'image/svg+xml',size:10},null));
  assert.throws(()=>newImage({type:'image/png',size:6000000},null));
});

test('orders are per gallery and file content never travels in RPC payloads', () => {
  const f=edit();
  f.images.unshift(newImage({type:'image/webp',size:30},'Blue'),newImage({type:'image/jpeg',size:12},null));
  const item=payload(f,categories);
  assert.deepEqual(item.images.map(i=>i.display_order),[0,0,1]);
  assert.ok(item.images.every(i=>!i.file));
});

test('failed uploads prevent saves and conflicts are reported', async () => {
  const f=edit();
  f.images.push(newImage({type:'image/webp',size:42},null));
  const client={storage:{from:()=>({upload:async()=>({error:{statusCode:403}})})}};
  await assert.rejects(saveProduct(client,f,categories),/upload failed/);
  await assert.rejects(saveProduct({rpc:async()=>({error:{code:'40001'}})},edit(),categories),/inventory changed/);
});

test('an unknown image conflict never attaches an existing file, and a retry reuses confirmed uploads', async () => {
  const form = edit();
  form.images.push(newImage({type:'image/webp',size:42},null));
  let calls = 0;
  const client = {
    storage: { from: () => ({ upload: async () => ++calls === 1 ? {error:{statusCode:'409'}} : {} }) },
    rpc: async () => ({ error: {code:'40001'} }),
  };
  await assert.rejects(saveProduct(client,form,categories), /Image name conflict/);
  await assert.rejects(saveProduct(client,form,categories), /inventory changed/);
  await assert.rejects(saveProduct(client,form,categories), /inventory changed/);
  assert.equal(calls,2);
});
