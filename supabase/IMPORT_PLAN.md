# Initial demo catalog · completed

Migration repair and catalog publication were separately approved and verified. This is the original review checklist. Do not repeat either operation on the populated store.

## Review

The seed publishes 4 categories, 11 products, 118 variants and 36 local image paths. All rows become active. Each size and color combination has 10 demo units (1,180 total). Physical balances and browser adjustments are unverified. The database stores ordinary integer quantities with no demo flag. Keep real sales disabled until stock is reconciled.

Only the following descriptions differ from src/products.json.

### d2

This fitted beige dress pairs easily with a relaxed blazer. Wear it with flats by day or add heels and a small bag for dinner.

فستان بيج بقصّة محدّدة للقوام، ينسجم مع بليزر واسع. نسّقيه مع حذاء مسطّح نهارًا، أو اختاري كعبًا عاليًا وحقيبة صغيرة لإطلالة مسائية.

### sA

An oversized blazer sets the tone for this taupe set. Layer it over a white tee for a clean contrast, or pair it with similar shades for a softer look.

يمنح البليزر الواسع هذا الطقم بلونه البني المائل إلى الرمادي طابعًا عصريًا. ارتديه فوق تيشيرت أبيض لإبراز التباين، أو اختاري درجات متقاربة لإطلالة هادئة.

### sB

Dark denim gives this utility-inspired set a bold look. Keep the focus on the matching pieces with simple trainers and a neutral bag.

يجمع هذا الطقم بين لون الدنيم الداكن والطابع العملي. نسّقيه مع حذاء رياضي بسيط وحقيبة بلون محايد لتبرزي تناغم القطعتين.

### bNew2

Choose cream for a light accent or chocolate brown for a richer contrast. This everyday tote pairs just as easily with jeans as it does with tailored trousers.

اختاري اللون الكريمي للمسة فاتحة أو البني الشوكولاتة لتباين أعمق. تنسجم حقيبة التوت اليومية مع الجينز والبنطلون الكلاسيكي على حدّ سواء.

### c1

A classic white tee that works on its own or under a blazer. Tuck it into wide-leg trousers to define the waist, or wear it loose with jeans.

تيشيرت أبيض كلاسيكي يمكنكِ ارتداؤه بمفرده أو تحت بليزر. أدخليه في خصر بنطلون واسع الساقين لإبراز الخصر، أو اتركيه منسدلًا مع الجينز.

## Reconcile migration history after approval

1. Confirm the linked project reference and capture a schema backup. Compare the live definitions with migrations/001_initial_schema.sql again, including grants, triggers and policy expressions. Stop on drift.
2. Inspect `supabase migration list --linked`. Proceed only if the CLI recognizes the local version 001 and the remote history remains empty. Stop on a skipped filename or version mismatch. Never replay the initial DDL or reset the project.
3. With explicit repair approval, use `supabase migration repair 001 --status applied --linked` to record the existing baseline. Confirm matching lists and no pending migration with `supabase db push --dry-run --linked`. Stop if results differ. [CLI reference](https://supabase.com/docs/reference/cli/supabase-migration-repair)

## Publish after separate import approval

1. Confirm the target again. Run verify_initial_schema.sql and pre_import_check.sql as owner. Require seven rows, all preflight flags true, empty catalog, unchanged grants and all 11 matching RLS policies. Review any changes since verification.
2. Verify seeds/001_catalog.sql SHA-256 against the reviewed file. Recheck any differences before execution.

   `D731C880D2B3748CFFE9DAD3DDFB191E2B7DA361E87D0F68E5838369E6EDDAF8`

3. Execute the entire seed once as owner. A five-second lock timeout bounds lock waits. Locked emptiness checks reject existing data. Inserts use normal unique constraints and foreign keys. Any error aborts the transaction. Roll back any open failed transaction and inspect the cause before retrying.
4. After commit, verify active counts, all bilingual descriptions, ordered variant and gallery keys, 36 distinct paths and 1,180 demo units. Confirm orders, order items and admin membership are unchanged. On uncertain commit status, inspect counts first. Never clear or overwrite data to force a retry.
