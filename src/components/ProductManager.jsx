import React from 'react';
import { money } from '../utils/productDisplay.js';

export default function ProductManager({ t, categories, orders, createProduct }) {
  return (
    <div className="drawer-body">
      <p className="note">Demo product manager — changes are saved in this browser only. Not a secure admin dashboard.</p>
      <form className="form" onSubmit={createProduct}>
        <label>Product name<input name="name" required /></label>
        <label>Price (EGP)<input name="price" type="number" min="1" required /></label>
        <label>Category<select name="category">
          {categories.filter(c => c !== 'All').map(c => <option key={c}>{c}</option>)}
        </select></label>
        <label>Existing image path (optional)<input name="image" placeholder="images/Classic White Tee.png" /></label>
        <button className="primary">{t.save}</button>
      </form>
      <h3>Local orders: {orders.length}</h3>
      {orders.map(o => <p className="order" key={o.id}>#{o.id} · {o.name} · {money(o.total)}</p>)}
    </div>
  );
}
