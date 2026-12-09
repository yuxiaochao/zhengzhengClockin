-- 每日打卡表（每个家庭账号每天最多一条记录）
create table if not exists public.check_ins (
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  date_key text not null,
  checked_at timestamptz not null default now(),
  primary key (owner_id, date_key)
);

alter table public.check_ins enable row level security;
grant select, insert, update, delete on public.check_ins to authenticated;

create policy "check_ins_own_all"
  on public.check_ins
  for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- 周六礼物宝箱表
create table if not exists public.gifts (
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  id text not null,
  icon text not null default '🎁',
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create index if not exists gifts_owner_sort_idx on public.gifts (owner_id, sort_order, created_at);
alter table public.gifts enable row level security;
grant select, insert, update, delete on public.gifts to authenticated;

create policy "gifts_own_all"
  on public.gifts
  for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- 周六礼物领取记录表（每周周期最多领取一份）
create table if not exists public.claims (
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  week_key text not null,
  week_label text not null,
  gift_id text not null,
  gift_name text not null,
  gift_icon text not null default '🎁',
  claimed_at timestamptz not null default now(),
  primary key (owner_id, week_key)
);

create index if not exists claims_owner_claimed_idx on public.claims (owner_id, claimed_at desc);
alter table public.claims enable row level security;
grant select, insert, update, delete on public.claims to authenticated;

create policy "claims_own_all"
  on public.claims
  for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
