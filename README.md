# L&N Studio — Full-Stack Fashion E-Commerce

**[Live storefront](https://ln-studio-egypt.vercel.app/)** · [Run locally](#run-locally) · [Architecture](#architecture) · [Testing](#testing)

![React 18](https://img.shields.io/badge/React-18-20232A?logo=react)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-292A23?logo=javascript)
![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%C2%B7_Storage-183B31?logo=supabase)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)

L&N Studio is an English and Arabic fashion store built by **Jihan Eid**. Customers can explore a collection, choose a color and size, and place a cash-on-delivery order. Store staff manage the same catalog, stock balances and orders through a protected dashboard.

The project began as a React storefront with bundled product data and browser-local inventory. Moving checkout into PostgreSQL made it possible to share stock across devices, reject competing purchases of the last unit and safely retry an order after a network interruption. The original browser-only mode remains available for developers and portfolio reviewers.

> **For reviewers** — The live store accepts real orders. Browse freely, but use the [local demo](#run-locally) to try checkout. The live dashboard requires administrator enrollment.

## Customer experience

- **Bilingual storefront.** Switch between English and Arabic with right-to-left layouts. Search by either product name, category or color. Filter by category, size and favorites, then sort by featured order, price or rating.
- **Responsive galleries.** Browse color-specific photos with swatches, touch gestures, keyboard controls and thumbnails. Shared galleries cover colors without dedicated photos. The interface respects reduced-motion preferences.
- **Variant availability.** Select a size and color to see its stock. The bag checks quantities against that exact combination. Adding an item does not reserve it.
- **Guest checkout.** Review prices and delivery in EGP, then order without an account. Connected checkout supports cash on delivery only. The bag, wishlist and language preference persist in the browser.

## Administrator dashboard

The dashboard loads separately at `/admin`. Administrators sign in at `/admin/login` with email and password. The overview identifies the signed-in administrator.

| Area | What administrators can do |
| --- | --- |
| Products | Search, filter, create, edit, publish, archive and restore products. Manage bilingual copy, selling and original prices, variants, image previews and gallery order. |
| Categories | Add, rename, reorder or hide categories. Hiding a category hides its products while retaining their associations and stock. |
| Inventory | Edit balances by color and size. Filter for low stock (1–3 units) or out of stock (zero). Refresh before editing. Stale updates are rejected. |
| Orders | Filter by status, expand an order for delivery details and itemized totals, then confirm, ship or deliver it. Cancelling a pending or confirmed order restores stock once. |
| Settings | Edit the public store name, contact details, delivery fee and free-delivery threshold. Defaults are EGP 80 for delivery and free delivery from EGP 2,000. |

## Architecture

React components and custom hooks manage the interface. The Supabase JavaScript client connects the storefront and dashboard to PostgreSQL, Auth and Storage. PostgreSQL functions handle operations that must succeed or fail together.

| Layer | Implementation |
| --- | --- |
| Interface | React 18, JavaScript, responsive CSS, Lucide React icons and Vite |
| Catalog | One nested read fetches categories, products, variants and image paths. Open tabs on the same origin receive change notifications. Visible storefronts also refresh on focus and periodically. |
| Media | Original catalog assets live in `public/images/`. New uploads use a private Supabase Storage bucket. The app keeps stable object paths and fetches images under the viewer’s access policies. |
| Access | Supabase Auth verifies the user. PostgreSQL Row Level Security (RLS) checks administrator membership and catalog visibility. |
| Hosting | Vercel serves the Vite build. [Routing configuration](vercel.json) supports direct visits to admin pages. |

### How checkout protects stock

1. The [checkout client](src/lib/store.js) saves a random request ID with the current bag revision before submitting. A retry of the same attempt reuses that ID.
2. The [database checkout function](supabase/migrations/003_store_operations.sql) groups duplicate lines, locks catalog rows in a consistent order and checks current prices, availability and shipping.
3. The transaction deducts stock only when enough units remain and records the order with item snapshots. A failure rolls back the transaction. A matching retry returns the original receipt.
4. The browser clears the submitted bag after confirmation. If the response is lost, retry with the **same bag and delivery details**. Clearing site data discards the retry ID.

### Repository layout

```text
src/
├── App.jsx          Storefront entry and lazy-loaded admin routes
├── pages/           Storefront composition
├── components/      Galleries, filters, bag, checkout and shared UI
├── hooks/           Catalog, inventory, gallery and browser state
├── admin/           Authentication, product editor and store operations
├── lib/             Supabase clients, catalog mapping and checkout requests
├── utils/           Translations, pricing, media and inventory helpers
├── assets/          Optimized product card previews
└── products.json    Bundled demo catalog
public/images/       Original product and editorial images
supabase/
├── migrations/      Schema, RLS policies and transactional functions
└── seeds/           Optional initial demo catalog
tests/               Node.js automated tests
```

## Run locally

Use **Node.js 22 or newer** and npm. The locked Supabase client packages require Node.js 22+.

```bash
git clone https://github.com/jihaneid15/LN-Studio-Ecommerce.git
cd LN-Studio-Ecommerce
npm ci
npm run dev
```

Open the local URL printed by Vite. Use `npm install` when intentionally updating dependencies or regenerating the lockfile.

For the **browser-only demo**, leave both Supabase variables unset or blank. The bundled catalog, demo product manager, inventory changes and demo orders stay in the current browser. Use fictional checkout details. This mode does not require an administrator account.

### Connect your own Supabase project

Use an isolated project for development. The following setup assumes an empty database.

1. Apply [001 — initial schema](supabase/migrations/001_initial_schema.sql). Run the [schema verification](supabase/verify_initial_schema.sql) and [pre-import checks](supabase/pre_import_check.sql) as the project owner.
2. Optionally load the [demo catalog](supabase/seeds/001_catalog.sql) once into an empty catalog. Review the [import notes](supabase/IMPORT_PLAN.md) first. The seed uses demo quantities and excludes later dashboard changes.
3. Create a **private** Storage bucket named `product-images`. Limit files to 5 MiB and allow JPEG, PNG and WebP. Follow the [product setup notes](supabase/PRODUCT_MANAGEMENT.md) and apply [002 — product management](supabase/migrations/002_product_management.sql).
4. Apply [003 — store operations](supabase/migrations/003_store_operations.sql) and [004 — checkout limits](supabase/migrations/004_checkout_limits.sql) in order. Keep `ln_private` outside the exposed Data API schemas.
5. For dashboard access, create and confirm a user in Supabase Auth. A trusted database owner must enroll that user’s Auth UUID in `public.admin_users.user_id`. The application provides no administrator signup or self-enrollment.

For **existing stores**, verify migration history and backups before applying pending migrations. Never replay applied migrations or run the initial seed on a populated catalog. Back up database records and Storage files separately.

### Environment configuration

Copy [`.env.example`](.env.example) to `.env.local` beside `package.json`. Set both values using your own project.

```dotenv
VITE_SUPABASE_URL=<HTTPS project URL>
VITE_SUPABASE_PUBLISHABLE_KEY=<public publishable key>
```

Use the publishable key beginning with `sb_publishable_`. Vite includes client variables in the browser bundle. Keep private credentials out of these variables, the repository and dashboard Settings.

Restart `npm run dev` after changes. Set both variables in the hosting environment **before building**. A failed catalog request offers a retry. An empty connected catalog stays empty.

To check public read access during development, run this in the browser console on the local storefront.

```js
await (await import('/src/lib/supabase.js')).verifySupabaseConnection()
```

This sends a read-only HEAD request for product IDs. It checks table access without fetching product rows.

## Security and privacy

- The storefront uses an anonymous client. The [admin session](src/admin/session.js) is scoped to a browser tab. [Authorization](src/admin/access.js) verifies the current Auth user and their membership before showing the dashboard.
- Database policies restrict catalog writes and order reads to administrators. Guests can submit orders through a limited function without direct access to order tables. Connected checkout keeps new delivery details out of browser storage.
- Storage policies restrict uploads to administrators. Customers can retrieve private images associated with visible catalog entries. Original static assets remain accessible by URL.
- [Checkout limits](supabase/migrations/004_checkout_limits.sql) allow three new orders per normalized phone suffix and twelve per available network address in a rolling 15-minute window. Expired hashed entries are removed on the next accepted order. These limits supplement duplicate prevention.
- For production, use HTTPS and review administrator MFA, customer data retention, backup recovery and abuse monitoring.

## Testing

```bash
node --test
npm run build
npm run preview
```

The [test suite](tests/) covers administrator access and session isolation, catalog mapping, gallery behavior, product validation, stock calculations, shipping and checkout retries. The production build writes to `dist/`. Preview serves that build locally.

Run end-to-end order, cancellation and upload checks against an isolated Supabase project. A local preview built with production settings still writes to production.

---

**Author** · [Jihan Eid](https://github.com/jihaneid15)
