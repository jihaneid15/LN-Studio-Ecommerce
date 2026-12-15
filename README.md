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
- Browser persistence using localStorage for cart, favorites, language, custom products, inventory, and demo orders
- Demo checkout with form validation and cash-on-delivery selection
- Local-only product manager with inventory controls and demo order history

## Inventory

- Each product size starts with 10 demo units, including one-size items and custom products. Colors of the same size share that quantity. Product details show the selected size's quantity, **Low Stock** at 1–3 units, and **Out of Stock** at zero.
- Quick add uses the product's first size as before. Open product details to choose another size. A sold-out size or a size already at its bag limit cannot be added. Cart quantity controls use the same limit across colors.
- The bag does not reserve inventory. Checkout revalidates every size against current stock. A valid cash-on-delivery order saves the order, deducts stock, and empties the bag in a single localStorage write. Failed or duplicate submissions do not deduct stock. If stock is reduced while a bag is open, its lines are kept so the customer can adjust them.
- In **Manage products**, use the **Inventory** section to choose a product and see counts by size. **Set stock** replaces the selected size's quantity, including setting it to zero. **Add to stock** adds a positive whole number to the current count.
- Existing bags and order history are carried forward from `ln-cart` and `ln-orders` on the first successful inventory, bag, or order write. The original entries are retained. Older orders do not retroactively deduct demo stock. Favorites, language, and custom products continue to use their original keys.

Run the inventory rules tests with `node --test` and the production build with `npm run build`.

## Important limitations

Inventory and orders exist only in the current browser profile and site origin. Clearing site data removes local changes, and anyone with access to the browser can edit them. The product manager has no authentication. Tabs receive storage updates and serialize writes when the browser supports Web Locks. Browsers without Web Locks can experience races across tabs. There is no cross-device stock coordination or merchant fulfillment, and the demo card option does not process payments. Use test contact details in checkout. Product images are reused from the supplied ZIP.

## Future backend

Keep the React storefront and add a Node.js API using Express.js and PostgreSQL. Make the API authoritative for product prices, availability, delivery totals, and orders.

| API | Purpose |
| --- | --- |
| `GET /api/products`, `GET /api/products/:id` | Return catalog details, available sizes, and current stock. Accept the existing search, filter, and sort parameters. |
| `POST /api/orders` | Accept product IDs, sizes, colors, quantities, delivery details, and an idempotency key. Calculate totals on the server and return the saved order or a stock conflict with the affected sizes. |
| `GET /api/orders/:id` | Return order details to the order owner or authorized staff. |
| `GET /api/admin/inventory` | List inventory by product and size for authorized staff. |
| `POST /api/admin/inventory/adjustments` | Apply a set-stock or restock operation and record who made the change and why. |
| `POST /api/auth/login`, `POST /api/auth/logout` | Create or revoke a server-side session for staff and customer accounts. |

Use tables for `products`, `product_variants` (unique product and size, with a nonnegative stock constraint), `users`, `orders`, `order_items`, and `inventory_movements`. Keep color on order items while inventory is pooled by size. Order items should store the purchased quantity and unit price at the time of sale. Inventory movements should record the variant, signed quantity change, reason, timestamp, and related order or staff user.

Use HTTPS and server-side sessions with secure, HTTP-only cookies and CSRF protection. Hash passwords with Argon2id or use a managed identity provider. Enforce roles on every admin endpoint. For guest orders, associate checkout with a guest session and require an authorized session or a signed lookup token to read the order.

For checkout, aggregate quantities by variant, lock stock rows in a consistent order, then recheck stock and create the order, items, and inventory movements in one database transaction. Roll back the transaction on any shortage and return HTTP 409. Give each checkout request a unique idempotency key scoped to its user or guest session. Replays with the same payload should return the original order. Admin updates should use the same row locking and record their adjustments in the inventory ledger.
