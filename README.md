# L&N Store — React Edition

A React + Vite rebuild of the supplied L&N fashion storefront, using the original product catalog and image assets.

## Start

Install Node.js 18+ then run:

```bash
npm install
npm run dev
```

Open the local URL shown by Vite. For a production build, run `npm run build`.

## Features

- Responsive storefront and product detail modal with color-specific image galleries
- Arabic/English toggle and RTL layout
- Search, category and size filters, sorting by price and rating
- Favorites, cart quantities, and cart totals including demo delivery fee
- Browser persistence using localStorage for cart, favorites, language, custom products, and demo orders
- Demo checkout with form validation and cash-on-delivery selection
- Local-only product manager and list of demo orders

## Important limitations

This is a **front-end demo**, not a secure or production-ready online shop. Local storage is not a database; orders do not reach a merchant or server. The card option intentionally does **not** charge money or submit a payment. The product manager is not authenticated and must not be used for real administration. A production release needs an API, server-side validation, secure authentication/authorization, database, payment gateway, inventory management, and privacy/security review. Product images are reused from the supplied ZIP.
