# L&N Store — React Edition

A React + Vite rebuild of the supplied L&N fashion storefront, using the original product catalog and image assets.

## Start

Install Node.js 18+ then run:

```bash
npm install
npm run dev
```

Open the local URL shown by Vite. For a production build, run `npm run build`.

## Optional Supabase connection

Open `.env.local` next to `package.json` (copy `.env.example` if needed). Paste
the HTTPS project URL after `VITE_SUPABASE_URL=` and the public key beginning
with `sb_publishable_` after `VITE_SUPABASE_PUBLISHABLE_KEY=`. Only use public
values in Vite client variables. Leave both blank to keep Supabase disabled.

Restart `npm run dev`, open the local storefront and run this in the browser console
to check the connection on demand.

```js
await (await import('/src/lib/supabase.js')).verifySupabaseConnection()
```

This optional HEAD check tests public read access to product IDs. On page load,
the storefront reads categories, products, variants, stock and images together
using the publishable key. Configure both variables before the production build.
Only a build with both settings blank uses the bundled demo catalog. A failed
request offers a retry, and an empty response stays empty.

Checkout, order history, custom products and inventory edits remain browser-local.
For Supabase variants, the displayed quantity is capped at the latest fetched
stock. Reload to refresh it. Local orders never decrement Supabase inventory.

## Features

- Product cards and detail galleries with color swatches, image arrows, touch swipes, and keyboard navigation. Details retain clickable thumbnails. Fade and hover effects follow the browser's reduced-motion preference.
- Ivory Double-Breasted Suit at 2,850 EGP in XS–XL, with Ivory, Baby Blue, and Burgundy under one product.
- Arabic/English toggle and RTL layout
- Search, category and size filters, sorting by price and rating
- Favorites, cart quantities, and cart totals including demo delivery fee
- Browser persistence using localStorage for cart, favorites, language, custom products, inventory, and demo orders
- Demo checkout with form validation and cash-on-delivery selection
- Local-only product manager with inventory controls and demo order history

## Inventory

- Each product color and size combination starts with 10 demo units unless it already has a saved count. Product details show the selected variant's quantity, **Low Stock** at 1–3 units, and **Out of Stock** at zero.
- Quick add uses the selected color and the product's first size. Open product details to choose another size. The bag limit applies independently to each combination.
- The bag does not reserve inventory. Checkout revalidates every color and size against current stock. A valid cash-on-delivery order saves the order, deducts stock, and empties the bag in a single localStorage write. Failed or duplicate submissions do not deduct stock. If stock is reduced while a bag is open, its lines are kept so the customer can adjust them.
- In **Manage products**, choose a product, color, and size. **Set stock** replaces that variant's quantity, including setting it to zero. **Add to stock** adds a positive whole number to its current count.
- Older saved stock counts were shared across colors. The original first color inherits the exact size-level count, including zero. Other colors start at the standard 10 demo units. Variant updates take precedence over the retained size-only records.
- Existing bags and order history are carried forward from `ln-cart` and `ln-orders` on the first successful inventory, bag, or order write. The original entries are retained. Older orders do not retroactively deduct demo stock. Favorites, language, and custom products continue to use their original keys.

Run the inventory and gallery data tests with `node --test` and the production build with `npm run build`.

## Important limitations

Colors without dedicated photos use the product's original gallery. Inventory and orders exist only in the current browser profile and site origin. Clearing site data removes local changes, and anyone with access to the browser can edit them. The product manager has no authentication. Tabs receive storage updates and serialize writes when the browser supports Web Locks. Browsers without Web Locks can experience races across tabs. There is no cross-device stock coordination or merchant fulfillment, and the demo card option does not process payments. Use test contact details in checkout.

## Future backend

Keep the React storefront and add a Node.js API using Express.js and PostgreSQL. Make the API authoritative for product prices, availability, delivery totals, and orders.

| API | Purpose |
| --- | --- |
| `GET /api/products`, `GET /api/products/:id` | Return catalog details, available sizes, and current stock. Accept the existing search, filter, and sort parameters. |
| `POST /api/orders` | Accept product IDs, sizes, colors, quantities, delivery details, and an idempotency key. Calculate totals on the server and return the saved order or a stock conflict with the affected sizes. |
| `GET /api/orders/:id` | Return order details to the order owner or authorized staff. |
| `GET /api/admin/inventory` | List inventory by product, color, and size for authorized staff. |
| `POST /api/admin/inventory/adjustments` | Apply a set-stock or restock operation and record who made the change and why. |
| `POST /api/auth/login`, `POST /api/auth/logout` | Create or revoke a server-side session for staff and customer accounts. |

Use tables for `products`, `product_variants` (unique product, color, and size, with a nonnegative stock constraint), `users`, `orders`, `order_items`, and `inventory_movements`. Order items should store the variant, purchased quantity, and unit price at the time of sale. Inventory movements should record the variant, signed quantity change, reason, timestamp, and related order or staff user.

Use HTTPS and server-side sessions with secure, HTTP-only cookies and CSRF protection. Hash passwords with Argon2id or use a managed identity provider. Enforce roles on every admin endpoint. For guest orders, associate checkout with a guest session and require an authorized session or a signed lookup token to read the order.

For checkout, aggregate quantities by variant, lock stock rows in a consistent order, then recheck stock and create the order, items, and inventory movements in one database transaction. Roll back the transaction on any shortage and return HTTP 409. Give each checkout request a unique idempotency key scoped to its user or guest session. Replays with the same payload should return the original order. Admin updates should use the same row locking and record their adjustments in the inventory ledger.
