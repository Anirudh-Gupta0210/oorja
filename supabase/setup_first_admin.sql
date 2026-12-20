-- One-time owner setup for the OORJA admin dashboard.
-- Run this manually in the Supabase SQL Editor after inviting the owner
-- from Authentication > Users. No password or service-role key is used here.
do $$
declare
  owner_email text := lower(trim('replace-this-with-owner-email@example.invalid'));
  owner_id uuid;
begin
  if owner_email = 'replace-this-with-owner-email@example.invalid' then
    raise exception 'Replace the placeholder with the invited owner email before running this script.';
  end if;

  select id into owner_id
  from auth.users
  where lower(email) = owner_email;

  if owner_id is null then
    raise exception 'No Supabase Auth user exists for %. Invite this email in Authentication > Users first.', owner_email;
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
  where id = owner_id;

  raise notice 'OORJA admin role assigned to %. Ask the owner to sign out and back in to refresh their session.', owner_email;
end;
$$;
