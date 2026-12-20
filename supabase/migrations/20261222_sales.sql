-- Additive sales ledger for OORJA. This migration preserves products,
-- inventory, image storage, and all existing movement history.
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size text not null default '',
  colour text not null default '',
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  sold_at timestamptz not null default now(),
  note text not null default '',
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists sales_sold_at_idx on public.sales(sold_at desc);
create index if not exists sales_product_sold_at_idx on public.sales(product_id, sold_at desc);

alter table public.sales enable row level security;
drop policy if exists "Admins can read sales" on public.sales;
create policy "Admins can read sales" on public.sales for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
revoke all on public.sales from anon, authenticated;
grant select on public.sales to authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sales') then
    alter publication supabase_realtime add table public.sales;
  end if;
end $$;

-- Stock decrement, inventory movement, and the sale ledger row commit together.
-- The variant row lock serializes simultaneous sales so stock cannot be oversold.
create or replace function public.record_sale(
  p_product_id uuid,
  p_size text,
  p_colour text,
  p_quantity integer,
  p_unit_price numeric,
  p_sold_at timestamptz default now(),
  p_note text default ''
) returns public.sales
language plpgsql security definer set search_path = '' as $$
declare
  v_stock public.product_inventory;
  v_sale public.sales;
  v_name text;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_product_id is null or p_size is null or p_colour is null
     or p_quantity is null or p_quantity < 1
     or p_unit_price is null or p_unit_price < 0
     or p_sold_at is null then
    raise exception 'Enter a product, variant, positive whole quantity, selling price, and sale date';
  end if;

  select name into v_name from public.products where id = p_product_id for share;
  if not found then raise exception 'Product not found'; end if;

  insert into public.product_inventory(product_id, size, colour, quantity)
    values (p_product_id, p_size, p_colour, 0)
    on conflict (product_id, size, colour) do nothing;
  select * into v_stock from public.product_inventory
    where product_id = p_product_id and size = p_size and colour = p_colour for update;
  if v_stock.quantity < p_quantity then
    raise exception 'Not enough stock for this sale' using errcode = '23514';
  end if;

  update public.product_inventory
    set quantity = quantity - p_quantity, updated_at = now()
    where id = v_stock.id;
  insert into public.inventory_movements(product_id, product_name, size, colour, quantity_change, reason)
    values (p_product_id, v_name, p_size, p_colour, -p_quantity, 'sale');
  insert into public.sales(product_id, product_name, size, colour, quantity, unit_price, sold_at, note, recorded_by)
    values (p_product_id, v_name, p_size, p_colour, p_quantity, p_unit_price, p_sold_at, coalesce(p_note, ''), auth.uid())
    returning * into v_sale;
  return v_sale;
end;
$$;

revoke all on function public.record_sale(uuid,text,text,integer,numeric,timestamptz,text) from public, anon;
grant execute on function public.record_sale(uuid,text,text,integer,numeric,timestamptz,text) to authenticated;
