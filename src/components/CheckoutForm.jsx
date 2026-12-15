import React from 'react';
import { money } from '../utils/productDisplay.js';

export default function CheckoutForm({ t, method, setMethod, cart, subtotal, shipping, message, submitOrder, onBack, submitting }) {
  return (
    <div className="drawer-body">
      <button className="back" onClick={onBack}>← {t.back}</button>
      <p className="note">{t.privacy}</p>
      <form className="form" onSubmit={submitOrder}>
        <label>
          {t.name}
          <input name="name" required minLength="2" autoComplete="name" />
        </label>
        <label>
          {t.phone}
          <input name="phone" required pattern={'[0-9+\\(\\) \\-]{10,18}'} autoComplete="tel" />
        </label>
        <label>
          {t.address}
          <textarea name="address" required minLength="8" rows="3" />
        </label>
        <label>Payment<select value={method} onChange={e => setMethod(e.target.value)}>
          <option value="cod">{t.cod}</option>
          <option value="card">{t.card}</option>
        </select></label>
        <div className="totals">
          <div>
            {t.total}
            <b>{money(subtotal + shipping)}</b>
          </div>
        </div>
        {message && <p className="message" role="status">{message}</p>}
        <button className="primary" disabled={!cart.length || submitting}>{t.place}</button>
      </form>
    </div>
  );
}
