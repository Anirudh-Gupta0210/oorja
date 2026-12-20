-- Additive OORJA business tools. Preserves existing products, stock, sales, and photos.
-- Apply after 20261222_sales.sql.

alter table public.products add column if not exists sku text;
update public.products
set sku = 'OORJA-' || upper(substr(replace(id::text, '-', ''), 1, 12))
where sku is null or btrim(sku) = '';
alter table public.products alter column sku set not null;
create unique index if not exists products_sku_unique_idx on public.products(sku);

create or replace function public.assign_product_sku()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.sku is null or btrim(new.sku) = '' then
    new.sku := 'OORJA-' || upper(substr(replace(new.id::text, '-', ''), 1, 12));
  end if;
  return new;
end;
$$;
drop trigger if exists products_assign_sku on public.products;
create trigger products_assign_sku before insert or update of sku on public.products
for each row execute function public.assign_product_sku();

-- A staff member can operate the catalogue, inventory, and sales. Only an owner
-- (or legacy admin account) can delete products and view the private audit log.
drop policy if exists "Public can read available catalogue" on public.products;
create policy "Public can read available catalogue" on public.products for select to anon, authenticated
  using (available and not sold or (auth.role() = 'authenticated' and (auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff')));
drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products" on public.products for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'));
drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products" on public.products for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'))
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'));
drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products" on public.products for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner'));

drop policy if exists "Admins can read inventory" on public.product_inventory;
create policy "Admins can read inventory" on public.product_inventory for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'));
drop policy if exists "Admins can read inventory history" on public.inventory_movements;
create policy "Admins can read inventory history" on public.inventory_movements for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'));
drop policy if exists "Admins can read sales" on public.sales;
create policy "Admins can read sales" on public.sales for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'));

-- Broaden only the role check in the existing locked-down, atomic RPCs.
do $$
declare v_signature text; v_definition text; v_old text := $needle$if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then$needle$;
begin
  foreach v_signature in array array[
    'public.record_inventory_movement(uuid,text,text,integer,text)',
    'public.set_inventory_quantity(uuid,text,text,integer,text)',
    'public.record_sale(uuid,text,text,integer,numeric,timestamptz,text)'
  ] loop
    v_definition := pg_get_functiondef(v_signature::regprocedure);
    if position(v_old in v_definition) = 0 then raise exception 'Could not safely update role check in %', v_signature; end if;
    v_definition := replace(v_definition, v_old, $replacement$if (auth.jwt() -> 'app_metadata' ->> 'role') not in ('admin', 'owner', 'staff') then$replacement$);
    execute v_definition;
  end loop;
end;
$$;

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'));
drop policy if exists "Admins can update product images" on storage.objects;
create policy "Admins can update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'))
  with check (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'));
drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner', 'staff'));

create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  summary text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_activity_logs_created_at_idx on public.admin_activity_logs(created_at desc);
alter table public.admin_activity_logs enable row level security;
drop policy if exists "Owners can read admin activity" on public.admin_activity_logs;
create policy "Owners can read admin activity" on public.admin_activity_logs for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'owner'));
revoke all on public.admin_activity_logs from anon, authenticated;
grant select on public.admin_activity_logs to authenticated;
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'admin_activity_logs') then
    alter publication supabase_realtime add table public.admin_activity_logs;
  end if;
end $$;

create or replace function public.log_oorja_admin_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_record jsonb; v_id uuid; v_action text; v_summary text;
begin
  if tg_op = 'DELETE' then v_record := to_jsonb(old); else v_record := to_jsonb(new); end if;
  v_id := nullif(v_record ->> 'id', '')::uuid;
  v_action := lower(tg_op);
  v_summary := case
    when tg_table_name = 'products' then initcap(v_action) || ' product: ' || coalesce(v_record ->> 'name', 'unknown')
    when tg_table_name = 'sales' then 'Recorded sale: ' || coalesce(v_record ->> 'product_name', 'unknown') || ' (' || coalesce(v_record ->> 'quantity', '?') || ' pieces)'
    else 'Stock movement: ' || coalesce(v_record ->> 'product_name', 'unknown') || ' (' || coalesce(v_record ->> 'quantity_change', '?') || ')'
  end;
  insert into public.admin_activity_logs(actor_id, action, entity_type, entity_id, summary, details)
    values (auth.uid(), v_action, tg_table_name, v_id, v_summary, v_record);
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
drop trigger if exists products_activity_log on public.products;
create trigger products_activity_log after insert or update or delete on public.products for each row execute function public.log_oorja_admin_activity();
drop trigger if exists inventory_movements_activity_log on public.inventory_movements;
create trigger inventory_movements_activity_log after insert on public.inventory_movements for each row execute function public.log_oorja_admin_activity();
drop trigger if exists sales_activity_log on public.sales;
create trigger sales_activity_log after insert on public.sales for each row execute function public.log_oorja_admin_activity();

-- Exposes bestseller product IDs only. Sales counts, prices, notes, and customers stay private.
create or replace function public.public_bestseller_product_ids()
returns table(product_id uuid)
language sql stable security definer set search_path = '' as $$
  select s.product_id
  from public.sales s join public.products p on p.id = s.product_id
  where p.available and not p.sold and s.product_id is not null
  group by s.product_id
  order by sum(s.quantity) desc, max(s.sold_at) desc
  limit 4
$$;
revoke all on function public.public_bestseller_product_ids() from public;
grant execute on function public.public_bestseller_product_ids() to anon, authenticated;
