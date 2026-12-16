import test from 'node:test';
import assert from 'node:assert/strict';
import { currentCart, placeOrder, quote, transitions, level } from '../src/lib/store.js';

const cart = [{id:'dress',qty:2,size:'S',color:'Red',price:99.99}];
const buyer = { name:'Test Guest',phone:'01000000000',address:'Example address' };

test('live cart uses current EGP prices, rounds in cents and applies free delivery at the threshold', () => {
  const settings = { shipping_fee:65, free_shipping_from:200 };
  assert.deepEqual(quote(cart,settings),{ subtotal:199.98, shipping:65 });
  const updated = currentCart(cart,[{id:'dress',price:100}]);
  assert.deepEqual(quote(updated,settings),{ subtotal:200, shipping:0 });
  assert.equal(cart[0].price,99.99);
});

test('a lost response reuses the original request ID without persisting contact details', async () => {
  let state={ cart,cartRevision:5 };
  const calls=[];
  const commit=async fn=>{
    const result=fn(state);
    if (result.error) return result.error;
    state=result;
  };
  const client={rpc:async (name,params)=>{
    assert.equal(name,'place_store_order');
    calls.push(params);
    if (calls.length===1) throw new Error('timeout');
    return { data:'receipt' };
  }};
  const submit=()=>placeOrder({client,commit,buyer,cart,shipping:65,revision:5});
  assert.equal((await submit()).error,'checkoutUnknown');
  assert.ok(!JSON.stringify(state).includes(buyer.phone));
  assert.equal((await submit()).receipt,'receipt');
  assert.equal(calls[0].request_id,calls[1].request_id);
  assert.deepEqual(state.cart,[]);
  assert.equal((await submit()).error,'cartChanged');
  assert.equal(calls.length,2);
});

test('concurrent cart changes survive a successful order', async ()=>{
  let state={cart,cartRevision:2};
  const commit=async fn=>{state=fn(state);};
  const client={rpc:async()=>{
    state={cart:[{id:'new'}],cartRevision:3};
    return {data:'receipt'};
  }};
  await placeOrder({client,commit,buyer,cart,shipping:65,revision:2});
  assert.equal(state.cart[0].id,'new');
});

test('low stock thresholds and terminal order states',()=>{
  assert.deepEqual([0,1,3,4].map(level),['Out of stock','Low stock','Low stock','In stock']);
  assert.deepEqual(transitions.shipped,['delivered']);
  assert.deepEqual(transitions.cancelled,[]);
  assert.deepEqual(transitions.delivered,[]);
});

test('a throttled request retains its cart and retry ID without saving contact details', async () => {
  let state = {cart,cartRevision:1};
  const commit = async fn => { state = fn(state); };
  const client = {rpc:async () => ({error:{message:'checkout_rate_limited'}})};
  const result = await placeOrder({client,commit,buyer,cart,shipping:80,revision:1});
  assert.equal(result.error,'checkoutLimited');
  assert.deepEqual(state.cart,cart);
  assert.ok(state.attempt.id);
  assert.ok(!JSON.stringify(state).includes(buyer.phone));
});
