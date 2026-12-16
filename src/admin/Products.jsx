import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowLeft, Plus, X, Pencil, Upload } from 'lucide-react';
import CatalogImage from '../components/CatalogImage.jsx';
import { money } from '../utils/productDisplay.js';
import { editProduct, matches, newImage, saveProduct, statusOf } from './products.js';
import './products.css';

function Preview({ image, client }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!image.file) return;
    const src = URL.createObjectURL(image.file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [image.file]);
  return image.file ? <img src={url || undefined} alt={image.file.name} /> :
    <CatalogImage client={client} path={image.image_path} alt="" />;
}

function Editor({ initial, categories, client, close, ready }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [gallery, setGallery] = useState('');
  const colors = [...new Set(form.variants.map(v => v.color.trim()).filter(Boolean))];
  const change = patch => setForm(current => ({ ...current, ...patch }));
  const field = name => ({ value: form[name], onChange: e => change({ [name]: e.target.value }) });
  function row(list, index, patch) {
    change({ [list]: form[list].map((v,i) => i === index ? { ...v, ...patch } : v) });
  }
  function remove(list, index) {
    change({ [list]: form[list].filter((_,i) => i !== index) });
  }
  function move(i, delta) {
    const images = [...form.images];
    const target = i + delta;
    [images[i], images[target]] = [images[target], images[i]];
    change({ images });
  }
  function upload(e) {
    try {
      const added = Array.from(e.target.files, file => newImage(file, gallery || null));
      change({ images: [...form.images, ...added] });
      setError('');
    } catch (err) { setError(err.message); }
    e.target.value = '';
  }
  async function submit(e) {
    e.preventDefault();
    if (busy || !ready) return;
    if (form.status === 'archived' && initial.status !== 'archived' &&
        !window.confirm('Archive this product and hide it from the storefront?')) return;
    setBusy(true);
    setError('');
    try {
      await saveProduct(client, form, categories);
      close('Product saved.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  const options = <><option value="">Shared gallery</option>
    {colors.map(c => <option key={c}>{c}</option>)}</>;
  return (
    <form className="pm-editor" onSubmit={submit}>
      <fieldset disabled={busy}>
        <button type="button" onClick={() => close()}><ArrowLeft /> Cancel</button>
        <h2>{initial.updated_at ? 'Edit product' : 'New product'}</h2>
        <section className="pm-fields">
          <label>Category<select required {...field('category_id')}>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name_en}{!c.is_active && ' (inactive)'}</option>)}
          </select></label>
          <label>Status<select {...field('status')}>
            <option value="draft">Draft</option><option value="published">Published</option>
            {initial.updated_at && <option value="archived">Archived</option>}
          </select></label>
          <label>English name<input required {...field('name_en')} /></label>
          <label>Arabic name<input lang="ar" dir="rtl" required {...field('name_ar')} /></label>
          <label>English description<textarea rows="4" {...field('description_en')} /></label>
          <label>Arabic description<textarea lang="ar" dir="rtl" rows="4" {...field('description_ar')} /></label>
          <label>Price (EGP)<input type="number" min="0" max="9999999999.99" step=".01" required {...field('price')} /></label>
          <label>Original price (EGP, optional)<input type="number" min="0" max="9999999999.99" step=".01" {...field('old_price')} /></label>
        </section>
        <section>
          <h3>Variants · {form.variants.length}</h3>
          <p>Enter one row per color and size. First appearance sets the option order.</p>
          {form.variants.map((v,i) => (
            <div className="pm-variant" key={v.id}>
              {['color','size','stock_quantity'].map(k => <label key={k}>
                {k === 'stock_quantity' ? 'Stock' : k === 'color' ? 'Color' : 'Size'}
                <input required type={k === 'stock_quantity' ? 'number' : 'text'} min="0" step="1"
                  value={v[k]} onChange={e => row('variants',i,{ [k]: e.target.value })} />
              </label>)}
              <button type="button" aria-label={'Remove variant ' + (i+1)} onClick={() => remove('variants',i)}><X /></button>
            </div>
          ))}
          <button className="pm-outline" type="button" onClick={() => change({ variants: [...form.variants,
            { id: crypto.randomUUID(), color: colors.at(-1) || '', size: '', stock_quantity: 0 }] })}><Plus /> Add variant</button>
        </section>
        <section>
          <h3>Images · {form.images.length}</h3>
          <p>First image in each gallery is its cover. Shared images appear for colors without their own gallery.</p>
          <div className="pm-fields">
            <label>Upload to<select value={gallery} onChange={e => setGallery(e.target.value)}>{options}</select></label>
            <label><span><Upload /> JPG, PNG or WebP · 5 MB each</span>
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={upload} />
            </label>
          </div>
          {form.images.map((image,i) => (
            <div className="pm-image" key={image.id}>
              <Preview image={image} client={client} />
              <select aria-label={'Gallery for image ' + (i+1)} value={image.color || ''}
                onChange={e => row('images',i,{color:e.target.value || null})}>
                {options}
                {image.color && !colors.includes(image.color) && <option>{image.color}</option>}
              </select>
              <button type="button" disabled={!i} aria-label={'Move image ' + (i+1) + ' up'} onClick={() => move(i,-1)}><ArrowUp /></button>
              <button type="button" disabled={i === form.images.length-1} aria-label={'Move image ' + (i+1) + ' down'} onClick={() => move(i,1)}><ArrowDown /></button>
              <button type="button" aria-label={'Remove image ' + (i+1)} onClick={() => remove('images',i)}><X /></button>
            </div>
          ))}
        </section>
        <div className="pm-save">
          {error && <span role="alert">{error}</span>}
          <button type="button" onClick={() => close()}>Cancel</button>
          <button className="pm-primary" type="submit" disabled={!ready}>{busy ? 'Saving…' : 'Save product'}</button>
        </div>
      </fieldset>
    </form>
  );
}

export default function Products({ client }) {
  const [list, setList] = useState(null);
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      setFailed(false);
      setList(null);
      const [cats, products] = await Promise.all([
        client.from('categories').select('id,name_en,is_active').order('display_order').abortSignal(controller.signal),
        client.from('products').select('*,product_variants(*),product_images(*)')
          .order('display_order').order('id').abortSignal(controller.signal),
      ]);
      if (controller.signal.aborted) return;
      if (cats.error || products.error) setFailed(true);
      else setList({ categories: cats.data, products: products.data });
    }
    read().catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [client, refresh]);
  const reload = () => setRefresh(n => n+1);
  if (failed) return <p role="alert">Could not load products. <button onClick={reload}>Retry</button></p>;
  if (!list) return <p role="status">Loading products…</p>;
  const { products, categories } = list;
  // Existing projects can preview the editor while migration 002 is pending.
  const ready = !products.length || Object.hasOwn(products[0], 'archived_at');
  const shown = products.filter(p => matches(p,query,category));
  function open(p) {
    setNotice('');
    setEditing(editProduct(p,categories));
    window.scrollTo(0,0);
  }
  function close(message) {
    setEditing(null);
    setNotice(message || '');
    reload();
    window.scrollTo(0,0);
  }
  return <div className="pm">
    {!ready && <p role="status">Preview mode. Saving requires the product management migration.</p>}
    {editing ? <Editor initial={editing} categories={categories} client={client} close={close} ready={ready} /> : <>
      <div className="pm-tools">
        <input type="search" aria-label="Search products" placeholder="Search by name or ID" value={query} onChange={e => setQuery(e.target.value)} />
        <select aria-label="Filter category" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map(c => <option value={c.id} key={c.id}>{c.name_en}</option>)}
        </select>
        <button className="pm-primary" onClick={() => open()}><Plus /> Add product</button>
      </div>
      <p role="status">{notice} {shown.length} of {products.length} products</p>
      {shown.map(p => {
        const item = editProduct(p,categories);
        const cover = item.images.find(i => i.color === item.variants[0]?.color) || item.images[0];
        return <button className="pm-row" key={p.id} onClick={() => open(p)}>
          {cover ? <Preview image={cover} client={client} /> : <span>—</span>}
          <span><strong>{p.name_en}</strong><small>{categories.find(c => c.id === p.category_id)?.name_en}</small></span>
          <span>{money(p.price)}<small>{item.variants.reduce((n,v) => n+v.stock_quantity,0)} units</small></span>
          <span className={'pm-status ' + item.status}>{item.status}</span>
          <Pencil />
        </button>;
      })}
      {!shown.length && <p>No matching products.</p>}
    </>}
  </div>;
}
