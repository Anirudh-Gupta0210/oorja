-- Optional: assign a Supabase Auth user the OORJA staff role.
-- Invite the staff member first from Authentication > Users, replace the placeholder,
-- then run this in SQL Editor as a project owner. Staff cannot delete products or
-- read the owner-only activity log. Never put a password or service-role key here.
do $$
declare
  staff_email text := lower(trim('replace-with-invited-staff-email@example.invalid'));
  staff_id uuid;
begin
  if staff_email = 'replace-with-invited-staff-email@example.invalid' then
    raise exception 'Replace the placeholder with the invited staff email before running this script.';
  end if;
  select id into staff_id from auth.users where lower(email) = staff_email;
  if staff_id is null then
    raise exception 'No Supabase Auth user exists for %. Invite this email first.', staff_email;
  end if;
  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"staff"}'::jsonb
  where id = staff_id;
  raise notice 'OORJA staff role assigned to %. Ask the staff member to sign out and back in.', staff_email;
end;
$$;
