create table if not exists public.trips (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists trips_user_updated_idx
  on public.trips (user_id, updated_at desc);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'trips'
    ) then
    alter publication supabase_realtime add table public.trips;
  end if;
end;
$$;

revoke all on table public.trips from anon, public, authenticated;
grant select, insert, delete on table public.trips to authenticated;
grant update (data, updated_at) on table public.trips to authenticated;

alter table public.trips enable row level security;

create table if not exists public.trip_memberships (
  trip_id text not null references public.trips (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  access_level text not null check (access_level in ('read', 'edit')),
  invited_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

create index if not exists trip_memberships_user_idx
  on public.trip_memberships (user_id, created_at desc);

create table if not exists public.trip_share_links (
  token uuid primary key default gen_random_uuid(),
  trip_id text not null references public.trips (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  access_level text not null check (access_level in ('read', 'edit')),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists trip_share_links_trip_idx
  on public.trip_share_links (trip_id, created_at desc);

revoke all on table public.trip_memberships from anon, public, authenticated;
grant select on table public.trip_memberships to authenticated;
revoke all on table public.trip_share_links from anon, public, authenticated;
grant select on table public.trip_share_links to authenticated;

alter table public.trip_memberships enable row level security;
alter table public.trip_share_links enable row level security;

create or replace function public.is_trip_owner(p_trip_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.trips t
    where t.id = p_trip_id
      and t.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_trip_access(p_trip_id text, p_required_level text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_trip_owner(p_trip_id)
    or exists (
      select 1
      from public.trip_memberships m
      where m.trip_id = p_trip_id
        and m.user_id = (select auth.uid())
        and (
          p_required_level = 'read'
          or m.access_level = 'edit'
        )
    );
$$;

revoke all on function public.is_trip_owner(text) from public, anon;
revoke all on function public.has_trip_access(text, text) from public, anon;
grant execute on function public.is_trip_owner(text) to authenticated;
grant execute on function public.has_trip_access(text, text) to authenticated;

drop policy if exists "Users can read their own trips" on public.trips;
drop policy if exists "Users can read accessible trips" on public.trips;
create policy "Users can read their own trips"
  on public.trips for select to authenticated
  using (public.has_trip_access(id, 'read'));

drop policy if exists "Users can create their own trips" on public.trips;
create policy "Users can create their own trips"
  on public.trips for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own trips" on public.trips;
drop policy if exists "Owners and editors can update trips" on public.trips;
create policy "Users can update their own trips"
  on public.trips for update to authenticated
  using (public.has_trip_access(id, 'edit'))
  with check (public.has_trip_access(id, 'edit'));

drop policy if exists "Users can delete their own trips" on public.trips;
create policy "Users can delete their own trips"
  on public.trips for delete to authenticated
  using (public.is_trip_owner(id));

drop policy if exists "Users can read their trip memberships" on public.trip_memberships;
create policy "Users can read their trip memberships"
  on public.trip_memberships for select to authenticated
  using (user_id = (select auth.uid()) or public.is_trip_owner(trip_id));

drop policy if exists "Owners can read their trip share links" on public.trip_share_links;
create policy "Owners can read their trip share links"
  on public.trip_share_links for select to authenticated
  using (public.is_trip_owner(trip_id));

create or replace function public.create_trip_share_link(p_trip_id text, p_access_level text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_token uuid;
begin
  if auth.uid() is null or not public.is_trip_owner(p_trip_id) then
    raise exception 'Only the trip owner can create a share link';
  end if;
  if p_access_level is null or p_access_level not in ('read', 'edit') then
    raise exception 'Invalid share permission';
  end if;

  insert into public.trip_share_links (trip_id, created_by, access_level)
  values (p_trip_id, auth.uid(), p_access_level)
  returning token into v_token;

  return v_token;
end;
$$;

create or replace function public.preview_trip_share_link(p_token uuid)
returns table (trip_id text, trip_name text, access_level text, owner_user_id uuid)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select t.id, t.data ->> 'name', l.access_level, t.user_id
  from public.trip_share_links l
  join public.trips t on t.id = l.trip_id
  where auth.uid() is not null
    and l.token = p_token
    and l.revoked_at is null;
$$;

create or replace function public.accept_trip_share_link(p_token uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_link public.trip_share_links%rowtype;
  v_owner_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in before accepting a checklist invitation';
  end if;

  select l.* into v_link
  from public.trip_share_links l
  where l.token = p_token
    and l.revoked_at is null
  for update;

  if not found then
    raise exception 'This share link is invalid or has been revoked';
  end if;

  select t.user_id into v_owner_id
  from public.trips t
  where t.id = v_link.trip_id;

  if v_owner_id = auth.uid() then
    raise exception 'The trip owner already has access';
  end if;

  insert into public.trip_memberships (trip_id, user_id, access_level, invited_by)
  values (v_link.trip_id, auth.uid(), v_link.access_level, v_link.created_by)
  on conflict (trip_id, user_id) do nothing;

  return v_link.trip_id;
end;
$$;

create or replace function public.list_trip_members(p_trip_id text)
returns table (user_id uuid, email text, access_level text, created_at timestamptz)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not public.is_trip_owner(p_trip_id) then
    raise exception 'Only the trip owner can manage collaborators';
  end if;

  return query
  select m.user_id, u.email::text, m.access_level, m.created_at
  from public.trip_memberships m
  join auth.users u on u.id = m.user_id
  where m.trip_id = p_trip_id
  order by m.created_at;
end;
$$;

create or replace function public.update_trip_member_access(
  p_trip_id text,
  p_user_id uuid,
  p_access_level text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_trip_owner(p_trip_id) then
    raise exception 'Only the trip owner can manage collaborators';
  end if;
  if p_access_level is null or p_access_level not in ('read', 'edit') then
    raise exception 'Invalid collaborator permission';
  end if;

  update public.trip_memberships
  set access_level = p_access_level
  where trip_id = p_trip_id
    and user_id = p_user_id;

  if not found then
    raise exception 'Collaborator was not found';
  end if;
end;
$$;

create or replace function public.remove_trip_member(p_trip_id text, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_trip_owner(p_trip_id) then
    raise exception 'Only the trip owner can manage collaborators';
  end if;

  delete from public.trip_memberships
  where trip_id = p_trip_id
    and user_id = p_user_id;

  if not found then
    raise exception 'Collaborator was not found';
  end if;
end;
$$;

create or replace function public.revoke_trip_share_link(p_token uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_trip_id text;
begin
  select l.trip_id into v_trip_id
  from public.trip_share_links l
  where l.token = p_token;

  if v_trip_id is null or not public.is_trip_owner(v_trip_id) then
    raise exception 'Only the trip owner can revoke a share link';
  end if;

  update public.trip_share_links
  set revoked_at = now()
  where token = p_token
    and revoked_at is null;
end;
$$;

revoke all on function public.create_trip_share_link(text, text) from public, anon;
revoke all on function public.preview_trip_share_link(uuid) from public, anon;
revoke all on function public.accept_trip_share_link(uuid) from public, anon;
revoke all on function public.list_trip_members(text) from public, anon;
revoke all on function public.update_trip_member_access(text, uuid, text) from public, anon;
revoke all on function public.remove_trip_member(text, uuid) from public, anon;
revoke all on function public.revoke_trip_share_link(uuid) from public, anon;
grant execute on function public.create_trip_share_link(text, text) to authenticated;
grant execute on function public.preview_trip_share_link(uuid) to authenticated;
grant execute on function public.accept_trip_share_link(uuid) to authenticated;
grant execute on function public.list_trip_members(text) to authenticated;
grant execute on function public.update_trip_member_access(text, uuid, text) to authenticated;
grant execute on function public.remove_trip_member(text, uuid) to authenticated;
grant execute on function public.revoke_trip_share_link(uuid) to authenticated;

create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense', 'reserve')),
  description text not null check (length(trim(description)) > 0),
  amount_cents bigint not null check (amount_cents between 1 and 9007199254740991),
  occurred_on date not null,
  due_on date,
  status text not null check (status in ('pending', 'received', 'paid', 'active', 'released')),
  account_label text check (length(account_label) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (kind = 'income' and status in ('pending', 'received'))
    or (kind = 'expense' and status in ('pending', 'paid'))
    or (kind = 'reserve' and status in ('active', 'released'))
  )
);

create table if not exists public.finance_recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  frequency text not null check (frequency in ('weekly', 'monthly', 'yearly')),
  description text not null check (length(trim(description)) > 0),
  amount_cents bigint not null check (amount_cents between 1 and 9007199254740991),
  anchor_on date not null,
  next_occurrence_index integer not null default 1 check (next_occurrence_index > 0),
  ends_on date not null,
  due_offset_days integer,
  account_label text check (length(account_label) <= 80),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint finance_recurring_rules_end_check check (ends_on >= anchor_on),
  constraint finance_recurring_rules_id_user_unique unique (id, user_id)
);

alter table public.finance_entries
  add column if not exists recurring_rule_id uuid,
  add column if not exists recurrence_on date;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.finance_entries'::regclass
      and conname = 'finance_entries_recurring_rule_user_fkey'
  ) then
    alter table public.finance_entries
      add constraint finance_entries_recurring_rule_user_fkey
      foreign key (recurring_rule_id, user_id)
    references public.finance_recurring_rules (id, user_id)
    on delete cascade;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.finance_entries'::regclass
      and conname = 'finance_entries_recurrence_pair_check'
  ) then
    alter table public.finance_entries
      add constraint finance_entries_recurrence_pair_check
      check ((recurring_rule_id is null) = (recurrence_on is null));
  end if;
end;
$$;

create unique index if not exists finance_entries_recurring_occurrence_idx
  on public.finance_entries (recurring_rule_id, recurrence_on)
  where recurring_rule_id is not null;

create index if not exists finance_entries_user_occurred_idx
  on public.finance_entries (user_id, occurred_on desc);

create index if not exists finance_entries_user_status_idx
  on public.finance_entries (user_id, status);

create index if not exists finance_recurring_rules_user_active_idx
  on public.finance_recurring_rules (user_id, is_active);

revoke all on table public.finance_entries from anon, public;
grant select, insert, update, delete on table public.finance_entries to authenticated;

revoke all on table public.finance_recurring_rules from anon, authenticated, public;
grant select, insert, update on table public.finance_recurring_rules to authenticated;

alter table public.finance_entries enable row level security;
alter table public.finance_recurring_rules enable row level security;

drop policy if exists "Users can read their own finance entries" on public.finance_entries;
create policy "Users can read their own finance entries"
  on public.finance_entries for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own finance entries" on public.finance_entries;
create policy "Users can create their own finance entries"
  on public.finance_entries for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own finance entries" on public.finance_entries;
create policy "Users can update their own finance entries"
  on public.finance_entries for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own finance entries" on public.finance_entries;
create policy "Users can delete their own finance entries"
  on public.finance_entries for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own finance recurring rules" on public.finance_recurring_rules;
create policy "Users can read their own finance recurring rules"
  on public.finance_recurring_rules for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own finance recurring rules" on public.finance_recurring_rules;
create policy "Users can create their own finance recurring rules"
  on public.finance_recurring_rules for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own finance recurring rules" on public.finance_recurring_rules;
create policy "Users can update their own finance recurring rules"
  on public.finance_recurring_rules for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.finance_next_recurrence_date(
  p_anchor_on date,
  p_frequency text,
  p_occurrence_index integer
)
returns date
language sql
immutable
set search_path = public, pg_temp
as $$
  select case
    when p_frequency = 'weekly' then p_anchor_on + (7 * p_occurrence_index)
    when p_frequency = 'monthly' then (
      date_trunc('month', p_anchor_on::timestamp)
      + make_interval(months => p_occurrence_index)
      + make_interval(days =>
        least(
          extract(day from p_anchor_on)::integer,
          extract(day from (
            date_trunc('month', p_anchor_on::timestamp)
            + make_interval(months => p_occurrence_index + 1)
            - interval '1 day'
          ))::integer
        ) - 1
      )
    )::date
    when p_frequency = 'yearly' then make_date(
      extract(year from p_anchor_on)::integer + p_occurrence_index,
      extract(month from p_anchor_on)::integer,
      least(
        extract(day from p_anchor_on)::integer,
        extract(day from (
          make_date(
            extract(year from p_anchor_on)::integer + p_occurrence_index,
            extract(month from p_anchor_on)::integer,
            1
          ) + interval '1 month - 1 day'
        ))::integer
      )
    )
    else null
  end;
$$;

create or replace function public.create_recurring_finance_entry(
  p_kind text,
  p_description text,
  p_amount_cents bigint,
  p_occurred_on date,
  p_due_on date,
  p_status text,
  p_account_label text,
  p_frequency text,
  p_ends_on date
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_rule_id uuid;
  v_entry_id uuid;
  v_ends_on date;
begin
  if v_user_id is null then
    raise exception 'Sign in before creating a recurring finance entry';
  end if;
  if p_kind not in ('income', 'expense') then
    raise exception 'Only income and expenses can recur';
  end if;
  if p_frequency not in ('weekly', 'monthly', 'yearly') then
    raise exception 'Invalid recurrence frequency';
  end if;
  if p_ends_on is not null and p_ends_on < p_occurred_on then
    raise exception 'The recurrence end date cannot be before its first occurrence';
  end if;

  v_ends_on := coalesce(p_ends_on, (p_occurred_on + interval '3 years')::date);

  insert into public.finance_recurring_rules (
    user_id, kind, frequency, description, amount_cents, anchor_on,
    next_occurrence_index, ends_on, due_offset_days, account_label
  )
  values (
    v_user_id, p_kind, p_frequency, trim(p_description), p_amount_cents, p_occurred_on,
    1, v_ends_on, p_due_on - p_occurred_on, nullif(trim(p_account_label), '')
  )
  returning id into v_rule_id;

  insert into public.finance_entries (
    user_id, kind, description, amount_cents, occurred_on, due_on, status,
    account_label, recurring_rule_id, recurrence_on
  )
  values (
    v_user_id, p_kind, trim(p_description), p_amount_cents, p_occurred_on, p_due_on, p_status,
    nullif(trim(p_account_label), ''), v_rule_id, p_occurred_on
  )
  returning id into v_entry_id;

  return v_entry_id;
end;
$$;

create or replace function public.generate_due_finance_entries(p_through_date date)
returns integer
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_rule public.finance_recurring_rules%rowtype;
  v_occurrence_on date;
  v_through_date date := least(p_through_date, current_date + 1);
  v_created integer := 0;
  v_inserted integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in before generating recurring finance entries';
  end if;

  for v_rule in
    select *
    from public.finance_recurring_rules
    where user_id = auth.uid()
      and is_active
    order by id
    for update
  loop
    v_occurrence_on := public.finance_next_recurrence_date(
      v_rule.anchor_on, v_rule.frequency, v_rule.next_occurrence_index
    );

    while v_occurrence_on <= v_through_date and v_occurrence_on <= v_rule.ends_on loop
      insert into public.finance_entries (
        user_id, kind, description, amount_cents, occurred_on, due_on, status,
        account_label, recurring_rule_id, recurrence_on
      )
      values (
        v_rule.user_id,
        v_rule.kind,
        v_rule.description,
        v_rule.amount_cents,
        v_occurrence_on,
        case when v_rule.due_offset_days is null then null else v_occurrence_on + v_rule.due_offset_days end,
        'pending',
        v_rule.account_label,
        v_rule.id,
        v_occurrence_on
      )
      on conflict (recurring_rule_id, recurrence_on)
        where recurring_rule_id is not null
        do nothing;

      get diagnostics v_inserted = row_count;
      v_created := v_created + v_inserted;
      v_rule.next_occurrence_index := v_rule.next_occurrence_index + 1;
      v_occurrence_on := public.finance_next_recurrence_date(
        v_rule.anchor_on, v_rule.frequency, v_rule.next_occurrence_index
      );
    end loop;

    update public.finance_recurring_rules
    set next_occurrence_index = v_rule.next_occurrence_index,
        is_active = v_occurrence_on <= v_rule.ends_on,
        updated_at = now()
    where id = v_rule.id
      and user_id = v_rule.user_id;
  end loop;

  return v_created;
end;
$$;

revoke all on function public.finance_next_recurrence_date(date, text, integer) from public, anon;
revoke all on function public.create_recurring_finance_entry(text, text, bigint, date, date, text, text, text, date) from public, anon;
revoke all on function public.generate_due_finance_entries(date) from public, anon;
grant execute on function public.finance_next_recurrence_date(date, text, integer) to authenticated;
grant execute on function public.create_recurring_finance_entry(text, text, bigint, date, date, text, text, text, date) to authenticated;
grant execute on function public.generate_due_finance_entries(date) to authenticated;
