import React, { useEffect, useState } from 'react';
import { Plus, RefreshCw, ChevronDown } from 'lucide-react';
import { money } from '../utils/productDisplay.js';
import { level, transitions, notifyCatalog } from '../lib/store.js';
import './operations.css';

const pageSize = 25;
function query(client, page, offset, status) {
  switch (page) {
    case 'Inventory':
      return client.from('product_variants')
        .select('id,product_id,color,size,stock_quantity,updated_at,products!inner(name_en,name_ar,archived_at,is_active)')
        .eq('is_active',true).is('products.archived_at',null)
        .order('product_id').order('color_order').order('size_order');
    case 'Categories':
      return client.from('categories').select('id,name_en,name_ar,is_active,display_order,updated_at,products(count)')
        .order('display_order').order('name_en');
    case 'Orders': {
      let request = client.from('orders').select('id,created_at,status,subtotal,shipping,total',{ count:'exact' });
      if (status) request = request.eq('status',status);
      return request.order('created_at',{ascending:false}).order('id').range(offset,offset+pageSize-1);
    }
    case 'Settings':
      return client.from('store_settings').select('*').eq('id',true).single();
  }
}

function Inventory({ data, save, client, busy }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const rows = data.filter(v => [v.products.name_en,v.products.name_ar,v.product_id,v.color,v.size]
    .join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const shown = rows.filter(v => !filter || level(v.stock_quantity) === filter);
  return <>
    <input type="search" placeholder="Find a product, color or size" aria-label="Find inventory"
      value={search} onChange={e => setSearch(e.target.value)} />
    <div className="ops-filters">
      {['','Low stock','Out of stock','In stock'].map(s =>
        <button key={s} aria-pressed={s === filter} onClick={() => setFilter(s)}>
          {s || 'All variants'} · {rows.filter(v => !s || level(v.stock_quantity) === s).length}
        </button>)}
    </div>
    <p>Low stock means 1–3 units. Save the new balance for each variant separately.</p>
    {!shown.length && <p>No matching variants.</p>}
    {shown.map(v => <form className="ops-stock" key={v.id + v.updated_at} onSubmit={e => {
      e.preventDefault();
      const stock_quantity = Number(e.currentTarget.elements.balance.value);
      save(client.from('product_variants').update({stock_quantity}).eq('id',v.id)
        .eq('updated_at',v.updated_at).select('id').single());
    }}>
      <div><strong>{v.products.name_en}</strong>
        <small>{v.color} · {v.size}{!v.products.is_active && ' · Draft'}</small></div>
      <span className={v.stock_quantity <= 3 ? 'ops-low' : ''}>{level(v.stock_quantity)}</span>
      <input type="number" name="balance" required min="0" max="2147483647" step="1"
        aria-label={'Stock for ' + v.products.name_en + ' ' + v.color + ' ' + v.size}
        defaultValue={v.stock_quantity} />
      <button disabled={busy} className="pm-outline">Save</button>
    </form>)}
  </>;
}

function Categories({ data, save, client, busy }) {
  const [edit,setEdit] = useState(null);
  if (!edit) return <>
    <button className="pm-primary" onClick={() => setEdit({display_order:Math.max(-1,...data.map(c=>c.display_order))+1})}>
      <Plus /> Add category
    </button>
    <p>Hiding a category also hides its products. Their associations and stock stay intact.</p>
    {data.map(c => <button key={c.id} className="ops-category" onClick={() => setEdit(c)}>
      <span><strong>{c.name_en}</strong><small lang="ar">{c.name_ar}</small></span>
      <span>{c.products[0].count} products</span>
      <span>{c.is_active ? 'Visible' : 'Hidden'}</span>
    </button>)}
  </>;
  return <form onSubmit={async e => {
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    const values={name_en:fields.get('name_en').trim(),name_ar:fields.get('name_ar').trim() || null,
      display_order:Number(fields.get('position')),is_active:fields.has('visible')};
    if (edit.is_active && !values.is_active && edit.products[0].count &&
       !window.confirm('Hide this category and its products from the store?')) return;
    const table=client.from('categories');
    const request=edit.id ? table.update(values).eq('id',edit.id).eq('updated_at',edit.updated_at) : table.insert(values);
    if (await save(request.select('id').single())) setEdit(null);
  }}>
    <div className="pm-fields">
      <label>English name<input required name="name_en" defaultValue={edit.name_en} /></label>
      <label>Arabic name<input name="name_ar" dir="rtl" lang="ar" defaultValue={edit.name_ar || ''} /></label>
      <label>Display order<input type="number" required min="0" name="position" defaultValue={edit.display_order} /></label>
      <label className="ops-check"><input type="checkbox" name="visible" defaultChecked={edit.is_active} /> Visible in store</label>
    </div>
    <div className="ops-actions"><button type="button" disabled={busy} onClick={() => setEdit(null)}>Cancel</button>
      <button className="pm-primary" disabled={busy}>Save category</button></div>
  </form>;
}

function OrderDetails({ order, client, save, busy }) {
  const [details,setDetails]=useState(null);
  const [failed,setFailed]=useState(false);
  useEffect(() => {
    const controller=new AbortController();
    client.from('orders').select('customer_name,phone,address,payment_method,order_items(name_en,quantity,color,size,unit_price,line_total)')
      .eq('id',order.id).abortSignal(controller.signal).single().then(({data,error}) => {
        if (controller.signal.aborted) return;
        if (error) setFailed(true);
        else setDetails(data);
      });
    return () => controller.abort();
  },[order.id,client]);
  if (failed) return <p role="alert">Could not load customer details. Reopen to retry.</p>;
  if (!details) return <p role="status">Loading order…</p>;
  return <div className="ops-details">
    <p>{order.id}</p>
    <strong dir="auto">{details.customer_name}</strong>
    <p dir="auto">{details.address}</p>
    <a dir="ltr" href={'tel:'+details.phone}>{details.phone}</a>
    {details.order_items.map((line,i) => <div className="ops-pair" key={i}>
      <span>{line.name_en}<small>{line.color} · {line.size} · {line.quantity} × {money(line.unit_price)}</small></span>
      <strong>{money(line.line_total)}</strong>
    </div>)}
    <div className="ops-pair"><span>Subtotal</span>{money(order.subtotal)}</div>
    <div className="ops-pair"><span>Delivery</span>{money(order.shipping)}</div>
    <div className="ops-pair"><strong>Cash on delivery</strong>{money(order.total)}</div>
    <div className="ops-actions">
      {transitions[order.status].map(next => <button disabled={busy} key={next}
        className={next==='cancelled'?'pm-outline':'pm-primary'} onClick={() => {
          if (next==='cancelled' && !window.confirm('Cancel this order and return its units to stock?')) return;
          save(client.rpc('set_store_order_status',{order_key:order.id,previous_status:order.status,next_status:next}));
        }}>{next==='cancelled'?'Cancel order':'Mark as '+next}</button>)}
    </div>
  </div>;
}

function Orders({ data, status, setFilter, count, offset, setOffset, ...rest }) {
  const [open,setOpen]=useState('');
  return <>
    <label>Order status<select value={status} onChange={e => setFilter(e.target.value)}>
      <option value="">All orders</option>
      {Object.keys(transitions).map(s => <option key={s}>{s}</option>)}
    </select></label>
    {!data.length && <p>No orders in this view.</p>}
    {data.map(o => <section key={o.id}>
      <button className="ops-order" aria-expanded={open===o.id} onClick={() => setOpen(open===o.id?'':o.id)}>
        <span>#{o.id.slice(0,8)}<small>{new Date(o.created_at).toLocaleString('en-GB',{timeZone:'Africa/Cairo'})} Cairo</small></span>
        <span className="pm-status">{o.status}</span><strong>{money(o.total)}</strong><ChevronDown />
      </button>
      {open===o.id && <OrderDetails order={o} {...rest} />}
    </section>)}
    {count>pageSize && <div className="ops-actions">
      <button disabled={!offset} onClick={()=>setOffset(offset-pageSize)}>Previous</button>
      <button disabled={offset+pageSize>=count} onClick={()=>setOffset(offset+pageSize)}>Next</button>
    </div>}
  </>;
}

function Settings({ data, client, save, busy }) {
  return <form key={data.updated_at} onSubmit={e=>{
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    const values=Object.fromEntries(Array.from(fields,([key,value])=>[key,value.trim()]));
    save(client.from('store_settings').update(values).eq('id',true).eq('updated_at',data.updated_at).select('id').single());
  }}>
    <p>These details are public. They appear in the storefront footer and at checkout.</p>
    <div className="pm-fields">
      <label>Store name<input required name="store_name" maxLength="100" defaultValue={data.store_name} /></label>
      <label>Contact email<input type="email" name="contact_email" maxLength="254" defaultValue={data.contact_email} /></label>
      <label>Contact phone<input type="tel" name="contact_phone" maxLength="32" defaultValue={data.contact_phone} /></label>
      <label>Delivery fee (EGP)<input type="number" name="shipping_fee" required min="0" step=".01" defaultValue={data.shipping_fee} /></label>
      <label>Free delivery from (EGP)<input type="number" name="free_shipping_from" required min="0" step=".01" defaultValue={data.free_shipping_from} /></label>
    </div>
    <p>Enter zero for the threshold to offer free delivery on every order.</p>
    <button className="pm-primary" disabled={busy}>Save settings</button>
  </form>;
}

const screens = { Inventory, Categories, Orders, Settings };

export default function Operations({ page, client }) {
  const [result,setResult]=useState(null);
  const [status,setStatus]=useState('');
  const [offset,setOffset]=useState(0);
  const [revision,setRevision]=useState(0);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const Screen=screens[page];
  function refresh() { setRevision(n=>n+1); }
  useEffect(()=>{
    const controller=new AbortController();
    setError('');
    query(client,page,offset,status).abortSignal(controller.signal).then(({data,error,count})=>{
      if (controller.signal.aborted) return;
      if (error) {
        setResult(null);
        setError('Could not load '+page.toLowerCase()+'. Check permissions and database setup.');
      } else setResult({data,count});
    });
    return ()=>controller.abort();
  },[client,page,revision,status,offset]);
  async function save(request) {
    if (busy) return false;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const {error}=await request;
      if (error) throw error;
      setMessage('Saved successfully.');
      refresh();
      notifyCatalog();
      return true;
    } catch (err) {
      setError(err.code==='23505'?'This category name already exists.':'Could not confirm the update. Refresh to check for changes before retrying.');
      return false;
    } finally { setBusy(false); }
  }
  return <div className="pm ops">
    <div className="ops-pair">
      <span role="status">{busy?'Saving…':message}</span>
      <button onClick={()=>{setMessage('');refresh();}} disabled={busy}><RefreshCw /> Refresh</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {result ? <Screen {...result} client={client} busy={busy} save={save} status={status}
      setFilter={s=>{setStatus(s);setOffset(0);}} offset={offset} setOffset={setOffset} /> :
      !error && <p role="status">Loading…</p>}
  </div>;
}
