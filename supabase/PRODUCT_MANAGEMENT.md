# Admin product management

The Products page reads through the signed-in Supabase client. On an existing populated catalog it stays in preview mode until migration 002 adds the archive column. Do not rerun the initial schema or demo seed.

## Activation after approval

1. Verify the target, migration 001 baseline, backups and administrator membership. Check that no existing Storage policies grant broader access to the new bucket.
2. Create a **private** bucket named `product-images` through Supabase Storage. Set the file size limit to 5 MiB and allow only `image/jpeg`, `image/png` and `image/webp`. Do not enable public access or upsert.
3. Apply only `002_product_management.sql` using the migration workflow. Verify its history entry, the archive constraint, function privileges and all three bucket-scoped policies. Existing catalog RLS remains required.
4. Reload Products. Confirm original product, variant and image counts before allowing any edits. Use an isolated test project or explicitly approved test product for write checks.

## Data model

Draft and archived products both have is_active false. Only archived products have archived_at set. A product can be restored by changing its status. Removing a variant or image retires the row. Re-adding an option explicitly sets its stock. Changing color or size creates a distinct combination. Gallery order is independent for each color. Shared photos are fallbacks.

The browser uploads under fresh UUID names before calling the security-invoker save function. Database changes are transactional. Storage and PostgreSQL cannot commit together. Failed or cancelled saves may leave private unreferenced files. Review those separately via the Storage API before any cleanup. There is no file overwrite or deletion policy in this migration.

Storefront sessions fetch visible objects through Storage RLS. Same-origin tabs receive catalog change notifications. Other browsers refresh on focus, periodic checks or reload. With migration 003 the connected store submits cash-on-delivery orders to Supabase.
