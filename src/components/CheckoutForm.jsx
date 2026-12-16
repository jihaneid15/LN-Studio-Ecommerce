import React from 'react';
import { money } from '../utils/productDisplay.js';

export default function CheckoutForm({ connected, t, method, setMethod, cart, subtotal, shipping, message, submitOrder, onBack, submitting }) {
  return (
    <div className="drawer-body">
      <button className="back" disabled={submitting} onClick={onBack}>← {t.back}</button>
      <p className="note">{connected ? t.deliveryPrivacy : t.privacy}</p>
      <form className="form" onSubmit={submitOrder}>
        <label>
          {t.name}
          <input name="name" required minLength="2" maxLength="120" autoComplete="name" />
        </label>
        <label>
          {t.phone}
          <input name="phone" required pattern={'[0-9+\\(\\) \\-]{10,18}'} autoComplete="tel" />
        </label>
        <label>
          {t.address}
          <textarea name="address" required minLength="8" maxLength="600" rows="3" />
        </label>
        <label>{t.payment}<select value={method} onChange={e => setMethod(e.target.value)}>
          <option value="cod">{t.cod}</option>
          {!connected && <option value="card">{t.card}</option>}
        </select></label>
        <div className="totals">
          <div>
            {t.total}
            <b>{money(subtotal + shipping)}</b>
          </div>
        </div>
        {message && <p className="message" role="status">{message}</p>}
        <button className="primary" disabled={!cart.length || submitting}>{connected ? t.placeOrder : t.place}</button>
      </form>
    </div>
  );
}
