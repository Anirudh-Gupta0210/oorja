-- Additive, moderated customer reviews. Existing business data is untouched.
-- Public submissions can only be created as pending; only authorised staff can approve.
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null check (char_length(btrim(product_name)) between 1 and 160),
  reviewer_name text not null check (char_length(btrim(reviewer_name)) between 2 and 60),
  rating smallint not null check (rating between 1 and 5),
  review_text text not null check (char_length(btrim(review_text)) between 20 and 1600),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists product_reviews_public_idx on public.product_reviews(product_id, created_at desc) where status='approved';
create index if not exists product_reviews_moderation_idx on public.product_reviews(created_at desc) where status='pending';
alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from anon, authenticated;
grant select, insert on public.product_reviews to anon, authenticated;
grant select, update, delete on public.product_reviews to authenticated;
drop policy if exists "Anyone can read approved product reviews" on public.product_reviews;
create policy "Anyone can read approved product reviews" on public.product_reviews for select to anon, authenticated using (status='approved');
drop policy if exists "Visitors can submit pending reviews" on public.product_reviews;
create policy "Visitors can submit pending reviews" on public.product_reviews for insert to anon, authenticated with check (status='pending' and product_id is not null);
drop policy if exists "OORJA staff can read all reviews" on public.product_reviews;
create policy "OORJA staff can read all reviews" on public.product_reviews for select to authenticated using ((auth.jwt()->'app_metadata'->>'role') in ('admin','owner','staff'));
drop policy if exists "OORJA staff can moderate reviews" on public.product_reviews;
create policy "OORJA staff can moderate reviews" on public.product_reviews for update to authenticated using ((auth.jwt()->'app_metadata'->>'role') in ('admin','owner','staff')) with check ((auth.jwt()->'app_metadata'->>'role') in ('admin','owner','staff'));
drop policy if exists "OORJA staff can delete reviews" on public.product_reviews;
create policy "OORJA staff can delete reviews" on public.product_reviews for delete to authenticated using ((auth.jwt()->'app_metadata'->>'role') in ('admin','owner','staff'));
-- Public-facing policy copy, editable by owners only.
create table if not exists public.site_policies (
  policy_key text primary key check (policy_key in ('shipping','returns','privacy','terms')),
  content text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.site_policies(policy_key,content) values
('shipping','Please contact OORJA to confirm delivery availability, charges and the expected dispatch or delivery details for your order.'),
('returns','Owner confirmation required: add the approved return and exchange policy here before customers rely on it.'),
('privacy','Wishlist and recently viewed product IDs are stored in local storage on your device. WhatsApp messages are handled through WhatsApp and OORJA. Supabase is used for the public catalogue and authorised business administration. This site does not process online payments.'),
('terms','Product availability, sizes, colours and prices can change. Confirm details directly with OORJA before purchase. A WhatsApp enquiry does not reserve an item or confirm a sale.')
on conflict(policy_key) do nothing;
alter table public.site_policies enable row level security;
revoke all on public.site_policies from anon,authenticated;
grant select on public.site_policies to anon,authenticated;
grant update(content,updated_at) on public.site_policies to authenticated;
drop policy if exists "Anyone can read public policies" on public.site_policies;
create policy "Anyone can read public policies" on public.site_policies for select to anon,authenticated using (true);
drop policy if exists "Owners can edit public policies" on public.site_policies;
create policy "Owners can edit public policies" on public.site_policies for update to authenticated using ((auth.jwt()->'app_metadata'->>'role') in ('admin','owner')) with check ((auth.jwt()->'app_metadata'->>'role') in ('admin','owner'));


