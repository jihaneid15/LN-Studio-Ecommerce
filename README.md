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

## Connected storefront and dashboard

With Supabase configured, checkout places **real cash-on-delivery orders**. The browser
stores the bag, a random checkout attempt ID, language and favorites. New customer
contact information is sent to Supabase and kept out of browser storage. Clearing
site data discards the retry ID. After a network timeout, retry with the same bag and
details before starting another order.

- Browse the bilingual catalog, switch colors and sizes, swipe galleries, filter,
  sort and save favorites. Shared images cover colors without a dedicated gallery.
- The server checks current prices, variant availability and shipping. Adding to
  the bag does not reserve units. Successful checkout deducts stock atomically.
- Sign in at `/admin/login` using an enrolled administrator account. The server
  checks `admin_users` membership. No signup or self-enrollment is provided.
- Inventory shows low stock at 1–3 units and out of stock at zero. Refresh before
  editing. Stale edits are rejected. Category visibility affects all child products.
- Orders show customer details on expansion. Confirm, ship and deliver in order.
  Pending and confirmed orders can be cancelled, which restores stock once.
- Settings contains **public information only**. The initial shipping fee is
  EGP 80, waived from EGP 2,000. Update both amounts under Settings.
- With both environment variables blank, the original browser-only demo remains
  available. Its products, inventory and orders are separate from the live database.

## Operations

Apply migrations in order on a clean project. Never rerun migrations or the demo
seed on a populated store. Follow [the product setup notes](supabase/PRODUCT_MANAGEMENT.md)
for the private image bucket. Keep `ln_private` outside exposed Data API schemas.
Use HTTPS. Before public launch review abuse controls on the guest checkout RPC,
customer retention, backups and administrator MFA. Do not put credentials into Settings.

Run `node --test` and `npm run build`. Use an isolated database for order tests.
Live checkout sends real customer details and changes inventory.
