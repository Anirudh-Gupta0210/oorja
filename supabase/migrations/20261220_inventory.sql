-- Additive inventory migration. Existing products and images are untouched.
-- Apply in the Supabase SQL editor as a project owner.
create table if not exists public.product_inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null default '',
  colour text not null default '',
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  constraint product_inventory_variant_unique unique (product_id, size, colour)
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size text not null default '',
  colour text not null default '',
  quantity_change integer not null check (quantity_change <> 0),
  reason text not null check (reason in ('initial stock', 'new stock', 'sale', 'correction')),
  created_at timestamptz not null default now()
);

create index if not exists inventory_movements_created_at_idx on public.inventory_movements(created_at desc);
create index if not exists inventory_movements_product_idx on public.inventory_movements(product_id, created_at desc);

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'product_inventory') then
    alter publication supabase_realtime add table public.product_inventory;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'inventory_movements') then
    alter publication supabase_realtime add table public.inventory_movements;
  end if;
end $$;

alter table public.product_inventory enable row level security;
alter table public.inventory_movements enable row level security;
drop policy if exists "Admins can read inventory" on public.product_inventory;
create policy "Admins can read inventory" on public.product_inventory for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can read inventory history" on public.inventory_movements;
create policy "Admins can read inventory history" on public.inventory_movements for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
-- No direct client writes are granted. All changes go through record_inventory_movement.
revoke all on public.product_inventory from anon, authenticated;
revoke all on public.inventory_movements from anon, authenticated;
grant select on public.product_inventory, public.inventory_movements to authenticated;

create or replace function public.record_inventory_movement(
  p_product_id uuid, p_size text, p_colour text, p_quantity_change integer, p_reason text
) returns public.product_inventory
language plpgsql security definer set search_path = '' as $$
declare v_row public.product_inventory;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_product_id is null or p_quantity_change is null or p_quantity_change = 0 or p_reason is null or p_reason not in ('initial stock', 'new stock', 'sale', 'correction') then
    raise exception 'Invalid inventory movement';
  end if;
  if p_size is null or p_colour is null then raise exception 'Size and colour are required'; end if;

  insert into public.product_inventory(product_id, size, colour, quantity)
    values (p_product_id, p_size, p_colour, 0)
    on conflict (product_id, size, colour) do nothing;

  select * into v_row from public.product_inventory
    where product_id = p_product_id and size = p_size and colour = p_colour for update;
  if v_row.quantity + p_quantity_change < 0 then
    raise exception 'Not enough stock for this sale' using errcode = '23514';
  end if;
  update public.product_inventory set quantity = quantity + p_quantity_change, updated_at = now()
    where id = v_row.id returning * into v_row;
  insert into public.inventory_movements(product_id, product_name, size, colour, quantity_change, reason)
    select p_product_id, name, p_size, p_colour, p_quantity_change, p_reason
    from public.products where id = p_product_id;
  if not found then raise exception 'Product not found'; end if;
  return v_row;
end;
$$;

create or replace function public.set_inventory_quantity(
  p_product_id uuid, p_size text, p_colour text, p_target_quantity integer
) returns public.product_inventory
language plpgsql security definer set search_path = '' as $$
declare v_row public.product_inventory; v_delta integer;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_product_id is null or p_target_quantity is null or p_target_quantity < 0 or p_size is null or p_colour is null then raise exception 'Invalid target quantity'; end if;
  insert into public.product_inventory(product_id, size, colour, quantity)
    values (p_product_id, p_size, p_colour, 0) on conflict (product_id, size, colour) do nothing;
  select * into v_row from public.product_inventory
    where product_id = p_product_id and size = p_size and colour = p_colour for update;
  v_delta := p_target_quantity - v_row.quantity;
  if v_delta <> 0 then
    update public.product_inventory set quantity = p_target_quantity, updated_at = now()
      where id = v_row.id returning * into v_row;
    insert into public.inventory_movements(product_id, product_name, size, colour, quantity_change, reason)
      select p_product_id, name, p_size, p_colour, v_delta, 'correction'
      from public.products where id = p_product_id;
    if not found then raise exception 'Product not found'; end if;
  end if;
  return v_row;
end;
$$;

-- Public-safe status only; exact quantities never leave the database.
create or replace function public.public_product_stock_status()
returns table(product_id uuid, size text, colour text, stock_status text)
language sql stable security definer set search_path = '' as $$
  select p.id, coalesce(i.size, ''), coalesce(i.colour, ''),
    case when coalesce(sum(i.quantity), 0) = 0 then 'Out of Stock'
         when coalesce(sum(i.quantity), 0) <= 3 then 'Low Stock'
         else 'In Stock' end
  from public.products p
  left join public.product_inventory i on i.product_id = p.id
  where p.available and not p.sold
  group by p.id, i.size, i.colour
$$;

-- Touch the existing public catalogue row after stock changes so its current
-- realtime subscription refreshes the status-only RPC for storefront visitors.
create or replace function public.touch_product_after_inventory_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    update public.products set updated_at = now() where id = old.product_id;
    return old;
  end if;
  update public.products set updated_at = now() where id = new.product_id;
  return new;
end;
$$;
drop trigger if exists product_inventory_touch_catalogue on public.product_inventory;
create trigger product_inventory_touch_catalogue after insert or update or delete on public.product_inventory
for each row execute function public.touch_product_after_inventory_change();

revoke all on function public.record_inventory_movement(uuid,text,text,integer,text) from public, anon;
grant execute on function public.record_inventory_movement(uuid,text,text,integer,text) to authenticated;
revoke all on function public.set_inventory_quantity(uuid,text,text,integer) from public, anon;
grant execute on function public.set_inventory_quantity(uuid,text,text,integer) to authenticated;
revoke all on function public.public_product_stock_status() from public;
grant execute on function public.public_product_stock_status() to anon, authenticated;

-- Existing products remain intact. Existing sizes/colours start with no recorded stock.
-- Add explicit zero rows so admin can initialize each product variant in the dashboard.
insert into public.product_inventory(product_id, size, colour, quantity)
select p.id, s.size, c.colour, 0
from public.products p
cross join lateral unnest(case when cardinality(p.sizes) = 0 then array['']::text[] else p.sizes end) s(size)
cross join lateral unnest(case when cardinality(p.colours) = 0 then array['']::text[] else p.colours end) c(colour)
on conflict (product_id, size, colour) do nothing;
