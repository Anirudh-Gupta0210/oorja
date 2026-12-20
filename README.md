# OORJA — House of Ethnic Wear

Responsive ethnic fashion catalogue built with React, Vite, Tailwind CSS and Supabase. The site is deployed exclusively on GitHub Pages at `https://<github-username>.github.io/oorja/`.

## Local development

```sh
npm ci
npm run dev
```

For a local Supabase connection, copy `.env.example` to `.env.local` and fill in the project URL and publishable key. Never put a Supabase service role key in this frontend or in GitHub Actions.

## Supabase setup

1. Create a Supabase project on the free plan.
2. Run `supabase/schema.sql` in the Supabase SQL Editor. This creates the catalogue table, enables RLS, restricts writes and image uploads to admin-role accounts, and enables product change events for realtime updates.
3. For an existing project, run `supabase/migrations/20261220_inventory.sql` in the SQL Editor after the catalogue schema. It is additive: it preserves products and images, initializes existing size/colour combinations at zero stock, creates private per-variant inventory and movement history, and adds admin-checked atomic RPCs. Public visitors receive availability labels only; exact quantities stay behind admin RLS. After it runs, owners should record their physical counts in **Admin → Inventory**.
4. Run `supabase/migrations/20261221_product_management.sql` after the inventory migration. It adds material, discount pricing, negotiation, featured and new-arrival fields without altering existing product data. The existing product RLS continues to restrict changes to authenticated admins.
5. Run `supabase/migrations/20261222_sales.sql` after the product and inventory migrations. It adds an admin-only sales ledger and the atomic `record_sale` RPC. Recording a sale writes the sale, creates its stock movement, and reduces the chosen size/colour quantity in one transaction; WhatsApp enquiries do not alter stock. The migration is additive and keeps sale snapshots if a product is later removed.
6. In Supabase Authentication, create a login for each owner. Grant the `admin` app metadata role to each account from the SQL Editor, replacing the emails below:

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   where email in ('owner-one@example.com', 'owner-two@example.com');
   ```

   App metadata is controlled by Supabase and cannot be changed by the signed-in user. Ask each owner to sign out and back in after granting the role so their session receives the updated claim.
7. In **Authentication → URL Configuration**, set the Site URL to `https://<github-username>.github.io/oorja/`. Add that same address to the Redirect URLs list.
8. Add the Supabase project URL and publishable key to local `.env.local` for local testing.

The browser bundle only receives the public publishable key. RLS controls product visibility and owner mutations. Public visitors can read available, unsold items; authenticated admins can manage all products and upload/delete images. The service role key must never be exposed.

## GitHub Pages deployment

1. Push this repository to GitHub with the default deployment branch named `main`.
2. In the repository, open **Settings → Pages → Build and deployment** and choose **GitHub Actions** as the source.
3. Open **Settings → Secrets and variables → Actions → Variables** and add:
   - `VITE_SUPABASE_URL` — the project URL from Supabase Project Settings → API.
   - `VITE_SUPABASE_PUBLISHABLE_KEY` — the publishable key from the same page.
4. Push to `main`, or run **Deploy OORJA to GitHub Pages** from the Actions tab. The workflow installs dependencies, builds with the `/oorja/` Vite base path and publishes `dist` to Pages.
5. Visit `https://<github-username>.github.io/oorja/` and sign in through **Owner Login** in the footer.

The included `404.html` restores deep links on GitHub Pages, and React Router uses the Vite base path as its basename. Static assets use `import.meta.env.BASE_URL`, so they resolve from the `/oorja/` project site. GitHub Actions variables are public build-time values; that is appropriate for the Supabase publishable key because database and storage access are enforced by RLS. Do not add a service role key to repository variables, secrets, or frontend environment files.

No payment processor or paid API is used. Product data is stored in Supabase rather than seeded into the app. Product edits are reflected through Supabase realtime subscriptions and normal catalogue refreshes.
