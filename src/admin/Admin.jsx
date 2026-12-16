import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Boxes, LayoutGrid, Layers, LogOut,
  Menu, Settings, ShieldCheck, Shirt, ShoppingBag, X } from 'lucide-react';
import useAdmin from './useAdmin.js';
import './admin.css';
import Products from './Products.jsx';
import Operations from './Operations.jsx';

const pages = [
  ['Overview', LayoutGrid], ['Products', Shirt], ['Categories', Layers],
  ['Inventory', Boxes], ['Orders', ShoppingBag], ['Settings', Settings],
];

function Brand() {
  return <div className="studio-brand">L<i>&amp;</i>N <span>Studio</span></div>;
}

function Login({ login, message, busy, configured }) {
  return (
    <main className="studio login-shell">
      <div className="login-art" aria-hidden="true"><Brand /></div>
      <div className="login-panel">
        <a href="/"><ArrowLeft /> Storefront</a>
        <form onSubmit={login} aria-busy={busy}>
          <Brand />
          <span className="studio-label">Studio administration</span>
          <h1>Sign in</h1>
          <label>Email address<input type="email" name="email" autoComplete="username" required /></label>
          <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
          {message && <p role="alert">{message}</p>}
          <button disabled={busy || !configured} type="submit">
            <span role="status">{busy ? 'Checking access…' : 'Sign in'}</span><ArrowRight />
          </button>
        </form>
        <small><ShieldCheck /> Authorized administrators only</small>
      </div>
    </main>
  );
}

function Dashboard({ email, logout, client }) {
  const [page, setPage] = useState('Overview');
  const [open, setOpen] = useState(false);
  const Toggle = open ? X : Menu;
  return (
    <div className="studio studio-shell" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
      <aside>
        <Brand />
        <button className="studio-toggle" aria-expanded={open} aria-controls="studio-menu"
          aria-label="Toggle navigation" onClick={() => setOpen(!open)}><Toggle /></button>
        <div id="studio-menu" className={open ? 'expanded' : ''}>
          <nav aria-label="Administration">
            {pages.map(([name, Icon]) => (
              <button key={name} aria-current={page === name ? 'page' : undefined}
                onClick={() => { setPage(name); setOpen(false); }}>
                <Icon />{name}
              </button>
            ))}
          </nav>
          <button className="studio-logout" onClick={() => logout()}><LogOut />Logout</button>
        </div>
      </aside>
      <main>
        <div className="studio-bar">
          <span className="studio-label">Administration</span>
          <a href="/" target="_blank" rel="noopener noreferrer">View store <ArrowUpRight /></a>
        </div>
        <h1>{page}</h1>
        {page === 'Overview' ? (
          <section className="studio-account">
            <div>
              <span className="studio-label"><ShieldCheck /> Administrator</span>
              <h2>Welcome to<br /><em>L&amp;N Studio</em></h2>
              <p>Signed in as<br /><strong>{email}</strong></p>
            </div>
            <div className="studio-photo" aria-hidden="true" />
          </section>
        ) : page === 'Products' ? (
          <Products client={client} />
        ) : (
          <Operations key={page} page={page} client={client} />
        )}
      </main>
    </div>
  );
}

export default function Admin() {
  const auth = useAdmin();
  return auth.email ? <Dashboard {...auth} /> : <Login {...auth} />;
}
