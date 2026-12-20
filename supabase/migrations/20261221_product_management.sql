-- Additive fields for parent-friendly catalogue management.
-- Existing products, photos and inventory rows remain unchanged.
alter table public.products
  add column if not exists material text not null default '',
  add column if not exists discount_price numeric(10,2),
  add column if not exists negotiation_enabled boolean not null default false,
  add column if not exists featured boolean not null default false,
  add column if not exists is_new_arrival boolean not null default false;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'products_discount_price_valid' and conrelid = 'public.products'::regclass) then
    alter table public.products add constraint products_discount_price_valid
      check (discount_price is null or (discount_price >= 0 and discount_price < price));
  end if;
end $$;

create index if not exists products_featured_idx on public.products(featured) where featured and available and not sold;
create index if not exists products_new_arrival_idx on public.products(is_new_arrival) where is_new_arrival and available and not sold;

-- Extend the existing stock correction RPC so product creation can distinguish
-- initial counts from later manual corrections. No stock tables or history reset.
drop function if exists public.set_inventory_quantity(uuid, text, text, integer);
create or replace function public.set_inventory_quantity(
  p_product_id uuid, p_size text, p_colour text, p_target_quantity integer,
  p_reason text default 'correction'
) returns public.product_inventory
language plpgsql security definer set search_path = '' as $$
declare v_row public.product_inventory; v_delta integer;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_product_id is null or p_target_quantity is null or p_target_quantity < 0 or p_size is null or p_colour is null
     or p_reason is null or p_reason not in ('initial stock', 'new stock', 'correction') then
    raise exception 'Invalid inventory correction';
  end if;
  insert into public.product_inventory(product_id, size, colour, quantity)
    values (p_product_id, p_size, p_colour, 0) on conflict (product_id, size, colour) do nothing;
  select * into v_row from public.product_inventory
    where product_id = p_product_id and size = p_size and colour = p_colour for update;
  v_delta := p_target_quantity - v_row.quantity;
  if v_delta <> 0 then
    update public.product_inventory set quantity = p_target_quantity, updated_at = now()
      where id = v_row.id returning * into v_row;
    insert into public.inventory_movements(product_id, product_name, size, colour, quantity_change, reason)
      select p_product_id, name, p_size, p_colour, v_delta, p_reason
      from public.products where id = p_product_id;
    if not found then raise exception 'Product not found'; end if;
  end if;
  return v_row;
end;
$$;
revoke all on function public.set_inventory_quantity(uuid,text,text,integer,text) from public, anon;
grant execute on function public.set_inventory_quantity(uuid,text,text,integer,text) to authenticated;
