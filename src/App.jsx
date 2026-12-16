import React from 'react';
import Storefront from './pages/Storefront.jsx';

const Admin = React.lazy(() => import('./admin/Admin.jsx'));

export default function App() {
  if (/^\/admin(?:\/|$)/.test(window.location.pathname)) {
    return <React.Suspense fallback={<p role="status">Checking access…</p>}><Admin /></React.Suspense>;
  }
  return <Storefront />;
}
