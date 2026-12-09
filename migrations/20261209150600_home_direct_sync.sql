-- 改为家庭直连免登录模式：去掉 owner_id 对 auth."user" 的外键限制，允许匿名发布密钥（anon）直接读写固定家庭空间 'zhengzheng_home'
do $$
declare
  rec record;
begin
  for rec in
    select tc.table_name, tc.constraint_name
    from information_schema.table_constraints tc
    where tc.constraint_type = 'FOREIGN KEY'
      and tc.table_schema = 'public'
      and tc.table_name in ('check_ins', 'gifts', 'claims')
  loop
    execute format('alter table public.%I drop constraint if exists %I', rec.table_name, rec.constraint_name);
  end loop;
end $$;

grant select, insert, update, delete on public.check_ins to anon;
grant select, insert, update, delete on public.gifts to anon;
grant select, insert, update, delete on public.claims to anon;

drop policy if exists "check_ins_home_anon" on public.check_ins;
create policy "check_ins_home_anon"
  on public.check_ins
  for all
  to anon
  using (owner_id = 'zhengzheng_home')
  with check (owner_id = 'zhengzheng_home');

drop policy if exists "gifts_home_anon" on public.gifts;
create policy "gifts_home_anon"
  on public.gifts
  for all
  to anon
  using (owner_id = 'zhengzheng_home')
  with check (owner_id = 'zhengzheng_home');

drop policy if exists "claims_home_anon" on public.claims;
create policy "claims_home_anon"
  on public.claims
  for all
  to anon
  using (owner_id = 'zhengzheng_home')
  with check (owner_id = 'zhengzheng_home');
