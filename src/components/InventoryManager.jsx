import React, { useRef, useState } from 'react';
import { productSizes } from '../utils/inventory.js';
import { productColors } from '../utils/productMedia.js';
import StockStatus from './StockStatus.jsx';

export default function InventoryManager({ inventory, t, lang }) {
  const { products, getStock, updateStock } = inventory;
  const [productId, setProductId] = useState(products[0]?.id);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const product = products.find(item => item.id === productId);
  if (!product) return null;

  const sizes = productSizes(product);
  const colors = productColors(product);
  const size = selectedSize || sizes[0];
  const color = selectedColor || colors[0];

  function changeSelection(setSelection, value) {
    setSelection(value);
    setAmount('');
    setMessage('');
  }

  async function save(event) {
    event.preventDefault();
    if (saveLock.current || !amount.trim()) return;
    const restock = event.nativeEvent.submitter?.value === 'restock';
    saveLock.current = true;
    setSaving(true);
    try {
      const error = await updateStock(product, size, color, Number(amount), restock);
      setMessage(t[error || 'stockSaved']);
      if (!error) setAmount('');
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  return (
    <section aria-label={t.inventory}>
      <h3>{t.inventory}</h3>
      <form className="form inventory-form" onSubmit={save}>
        <label>
          {t.inventoryProduct}
          <select disabled={saving} value={productId} onChange={event => {
            setSelectedSize('');
            setSelectedColor('');
            changeSelection(setProductId, event.target.value);
          }}>
            {products.map(item => (
              <option value={item.id} key={item.id}>{lang === 'ar' ? item.name_ar : item.name_en}</option>
            ))}
          </select>
        </label>
        <label>
          {t.color}
          <select disabled={saving} value={color} onChange={event => changeSelection(setSelectedColor, event.target.value)}>
            {colors.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label>
          {t.size}
          <select disabled={saving} value={size} onChange={event => changeSelection(setSelectedSize, event.target.value)}>
            {sizes.map(value => <option key={value} value={value}>{value} ({getStock(product, value, color)})</option>)}
          </select>
        </label>
        <StockStatus quantity={getStock(product, size, color)} t={t} />
        <label>
          {t.quantity}
          <input disabled={saving} type="number" min="0" step="1" required value={amount} onChange={event => setAmount(event.target.value)} />
        </label>
        <div className="inventory-actions">
          <button className="primary" disabled={saving} type="submit" value="set">{t.setStock}</button>
          <button className="primary" disabled={saving} type="submit" value="restock">{t.restock}</button>
        </div>
        {message && <p className="message" role="status">{message}</p>}
      </form>
    </section>
  );
}
