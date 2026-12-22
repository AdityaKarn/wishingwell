-- The Wishing Department: schema, row level security and server-side functions.
--
-- Access model: the browser never talks to Supabase. Every read and write goes
-- through the Next.js server using the secret (service role) key. RLS is on for
-- every table and the anon/authenticated roles hold no privileges, so a leaked
-- publishable key reveals nothing. The one exception lets a signed-in user read
-- their own admin_users row, which is how the server confirms a moderator.

create type public.wish_status     as enum ('pending', 'approved', 'rejected', 'removed');
create type public.response_status as enum ('pending', 'approved', 'rejected', 'removed');
create type public.report_status   as enum ('open', 'resolved', 'dismissed');
create type public.report_reason   as enum ('harmful', 'personal_info', 'spam', 'hateful', 'worried', 'other');

-- ---------------------------------------------------------------- tables

create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

create table public.wishes (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z2-9]{12}$'),
  owner_token_hash text not null unique check (owner_token_hash ~ '^[0-9a-f]{64}$'),
  body             text not null check (char_length(body) between 3 and 500),
  status           public.wish_status not null default 'pending',
  is_featured      boolean not null default false,
  needs_care       boolean not null default false,
  draw_count       integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  moderated_at     timestamptz,
  moderated_by     uuid references public.admin_users (user_id) on delete set null,
  constraint featured_must_be_approved check (not is_featured or status = 'approved')
);
create index wishes_status_created_idx on public.wishes (status, created_at);
create index wishes_featured_idx on public.wishes (id) where is_featured;

create table public.responses (
  id           uuid primary key default gen_random_uuid(),
  wish_id      uuid not null references public.wishes (id) on delete cascade,
  body         text not null check (char_length(body) between 3 and 300),
  status       public.response_status not null default 'pending',
  needs_care   boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  moderated_at timestamptz,
  moderated_by uuid references public.admin_users (user_id) on delete set null
);
create index responses_wish_status_idx on public.responses (wish_id, status);
create index responses_status_created_idx on public.responses (status, created_at);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  wish_id     uuid references public.wishes (id) on delete cascade,
  response_id uuid references public.responses (id) on delete cascade,
  reason      public.report_reason not null,
  details     text check (char_length(details) <= 300),
  status      public.report_status not null default 'open',
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.admin_users (user_id) on delete set null,
  constraint report_has_one_target check (num_nonnulls(wish_id, response_id) = 1)
);
create index reports_status_created_idx on public.reports (status, created_at);
create index reports_wish_idx on public.reports (wish_id);
create index reports_response_idx on public.reports (response_id);

-- One row of switches the dashboard can flip.
create table public.settings (
  id                     boolean primary key default true check (id),
  wishes_open            boolean not null default true,
  responses_open         boolean not null default true,
  max_responses_per_wish integer not null default 3 check (max_responses_per_wish between 1 and 20),
  updated_at             timestamptz not null default now()
);
insert into public.settings default values;

-- Who did what, and when. Never stores the text of a wish or response.
create table public.audit_log (
  id          bigint generated always as identity primary key,
  admin_id    uuid references public.admin_users (user_id) on delete set null,
  admin_email text not null,
  action      text not null,
  target_type text not null,
  target_id   text,
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

-- Keys are salted hashes that change daily. They are never joined to a wish.
create table public.rate_limits (
  key        text primary key,
  hits       integer not null default 1,
  expires_at timestamptz not null
);
create index rate_limits_expires_idx on public.rate_limits (expires_at);

-- ---------------------------------------------------------------- row level security

alter table public.admin_users enable row level security;
alter table public.wishes      enable row level security;
alter table public.responses   enable row level security;
alter table public.reports     enable row level security;
alter table public.settings    enable row level security;
alter table public.audit_log   enable row level security;
alter table public.rate_limits enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant select on public.admin_users to authenticated;
create policy "admins can see their own row" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

grant usage on schema public to service_role;
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- ---------------------------------------------------------------- housekeeping

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
-- draw_count changes should not look like edits
create trigger wishes_touch before update of status, is_featured, body on public.wishes
  for each row execute function public.touch_updated_at();
create trigger responses_touch before update on public.responses
  for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- public journeys

-- Counts a hit in a fixed window. True while the caller is within the limit.
create function public.take_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql set search_path = '' as $$
declare v_hits integer;
begin
  if random() < 0.02 then
    delete from public.rate_limits where expires_at < now();
  end if;
  insert into public.rate_limits as r (key, hits, expires_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update set
    hits       = case when r.expires_at < now() then 1 else r.hits + 1 end,
    expires_at = case when r.expires_at < now() then excluded.expires_at else r.expires_at end
  returning hits into v_hits;
  return v_hits <= p_limit;
end $$;

-- A random approved wish, avoiding those already seen this session where possible.
-- p_seen is ordered oldest to newest. When everything has been seen, only the
-- most recent wish is avoided, so the same note never comes up twice running
-- unless it is the only one in the well.
create function public.draw_wish(p_seen text[] default '{}')
returns table (id uuid, slug text, body text, approved_responses bigint)
language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  select w.id into v_id from public.wishes w
   where w.status = 'approved' and w.slug <> all (p_seen)
   order by random() limit 1;
  if v_id is null then
    select w.id into v_id from public.wishes w
     where w.status = 'approved'
     order by (w.slug = coalesce(p_seen[cardinality(p_seen)], '')), random() limit 1;
  end if;
  if v_id is null then return; end if;

  update public.wishes w set draw_count = w.draw_count + 1 where w.id = v_id;
  return query
    select w.id, w.slug, w.body,
           (select count(*) from public.responses r where r.wish_id = w.id and r.status = 'approved')
      from public.wishes w where w.id = v_id;
end $$;

-- A featured wish for the homepage; any approved wish if none are featured.
create function public.featured_wish()
returns table (slug text, body text) language sql stable set search_path = '' as $$
  select w.slug, w.body from public.wishes w
   where w.status = 'approved'
   order by w.is_featured desc, random() limit 1;
$$;

-- Checks the switches, the wish and the limit, then queues the response.
create function public.submit_response(p_slug text, p_body text, p_needs_care boolean)
returns text language plpgsql set search_path = '' as $$
declare v_wish uuid; v_settings public.settings;
begin
  select * into v_settings from public.settings;
  if not v_settings.responses_open then return 'closed'; end if;
  select w.id into v_wish from public.wishes w where w.slug = p_slug and w.status = 'approved';
  if v_wish is null then return 'not_found'; end if;
  if (select count(*) from public.responses r where r.wish_id = v_wish and r.status = 'approved')
     >= v_settings.max_responses_per_wish then return 'full'; end if;
  insert into public.responses (wish_id, body, needs_care) values (v_wish, p_body, p_needs_care);
  return 'ok';
end $$;

-- ---------------------------------------------------------------- moderation
-- Each function changes the row and writes the audit entry in one transaction.

create function public.write_audit(p_admin uuid, p_action text, p_type text, p_target text, p_detail jsonb default '{}')
returns void language plpgsql set search_path = '' as $$
declare v_email text;
begin
  select a.email into v_email from public.admin_users a where a.user_id = p_admin;
  if v_email is null then raise exception 'not_an_admin'; end if;
  insert into public.audit_log (admin_id, admin_email, action, target_type, target_id, detail)
  values (p_admin, v_email, p_action, p_type, p_target, p_detail);
end $$;

create function public.moderate_wish(p_admin uuid, p_id uuid, p_status public.wish_status)
returns text language plpgsql set search_path = '' as $$
declare v_from public.wish_status;
begin
  select w.status into v_from from public.wishes w where w.id = p_id for update;
  if v_from is null then return 'not_found'; end if;
  if v_from = p_status then return 'ok'; end if;
  update public.wishes w set
    status = p_status,
    is_featured = w.is_featured and p_status = 'approved',
    moderated_at = now(), moderated_by = p_admin
  where w.id = p_id;
  perform public.write_audit(p_admin, 'wish.' || p_status::text, 'wish', p_id::text, jsonb_build_object('from', v_from));
  return 'ok';
end $$;

create function public.feature_wish(p_admin uuid, p_id uuid, p_featured boolean)
returns text language plpgsql set search_path = '' as $$
begin
  update public.wishes w set is_featured = p_featured where w.id = p_id and w.status = 'approved';
  if not found then return 'not_approved'; end if;
  perform public.write_audit(p_admin, case when p_featured then 'wish.featured' else 'wish.unfeatured' end, 'wish', p_id::text);
  return 'ok';
end $$;

create function public.moderate_response(p_admin uuid, p_id uuid, p_status public.response_status)
returns text language plpgsql set search_path = '' as $$
declare v_from public.response_status; v_wish uuid; v_max integer;
begin
  select r.wish_id into v_wish from public.responses r where r.id = p_id;
  if v_wish is null then return 'not_found'; end if;
  -- Lock the wish so two moderators cannot both approve the last place.
  perform 1 from public.wishes w where w.id = v_wish for update;
  select r.status into v_from from public.responses r where r.id = p_id for update;
  if v_from is null then return 'not_found'; end if;
  if v_from = p_status then return 'ok'; end if;
  if p_status = 'approved' then
    select s.max_responses_per_wish into v_max from public.settings s;
    if (select count(*) from public.responses r where r.wish_id = v_wish and r.status = 'approved') >= v_max then
      return 'limit_reached';
    end if;
  end if;
  update public.responses r set status = p_status, moderated_at = now(), moderated_by = p_admin where r.id = p_id;
  perform public.write_audit(p_admin, 'response.' || p_status::text, 'response', p_id::text, jsonb_build_object('from', v_from));
  return 'ok';
end $$;

-- Permanent deletion. Responses and reports attached to a wish go with it.
create function public.erase_content(p_admin uuid, p_type text, p_id uuid)
returns text language plpgsql set search_path = '' as $$
begin
  if p_type = 'wish' then delete from public.wishes w where w.id = p_id;
  elsif p_type = 'response' then delete from public.responses r where r.id = p_id;
  else raise exception 'bad_type'; end if;
  if not found then return 'not_found'; end if;
  perform public.write_audit(p_admin, p_type || '.erased', p_type, p_id::text);
  return 'ok';
end $$;

-- Closes a report, optionally taking the reported content down with it.
create function public.close_report(p_admin uuid, p_id uuid, p_status public.report_status, p_remove boolean)
returns text language plpgsql set search_path = '' as $$
declare v_report public.reports;
begin
  select * into v_report from public.reports r where r.id = p_id for update;
  if v_report.id is null then return 'not_found'; end if;
  if v_report.status <> 'open' then return 'already_closed'; end if;
  if p_status = 'open' then raise exception 'bad_status'; end if;
  if p_remove and v_report.wish_id is not null then
    perform public.moderate_wish(p_admin, v_report.wish_id, 'removed');
  elsif p_remove then
    perform public.moderate_response(p_admin, v_report.response_id, 'removed');
  end if;
  -- Taking something down answers every open report about it.
  update public.reports r set status = p_status, resolved_at = now(), resolved_by = p_admin
   where r.id = p_id
      or (p_remove and r.status = 'open'
          and (r.wish_id = v_report.wish_id or r.response_id = v_report.response_id));
  perform public.write_audit(p_admin, 'report.' || p_status::text, 'report', p_id::text, jsonb_build_object('content_removed', p_remove));
  return 'ok';
end $$;

create function public.update_settings(p_admin uuid, p_wishes_open boolean, p_responses_open boolean, p_max integer)
returns text language plpgsql set search_path = '' as $$
begin
  update public.settings s set wishes_open = p_wishes_open, responses_open = p_responses_open, max_responses_per_wish = p_max where s.id;
  perform public.write_audit(p_admin, 'settings.updated', 'settings', null,
    jsonb_build_object('wishes_open', p_wishes_open, 'responses_open', p_responses_open, 'max_responses_per_wish', p_max));
  return 'ok';
end $$;

create function public.dashboard_stats() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'wishes',    (select jsonb_build_object(
                    'pending',  count(*) filter (where status = 'pending'),
                    'approved', count(*) filter (where status = 'approved'),
                    'rejected', count(*) filter (where status = 'rejected'),
                    'removed',  count(*) filter (where status = 'removed'),
                    'featured', count(*) filter (where is_featured),
                    'draws',    coalesce(sum(draw_count), 0)) from public.wishes),
    'responses', (select jsonb_build_object(
                    'pending',  count(*) filter (where status = 'pending'),
                    'approved', count(*) filter (where status = 'approved'),
                    'rejected', count(*) filter (where status = 'rejected'),
                    'removed',  count(*) filter (where status = 'removed')) from public.responses),
    'open_reports', (select count(*) from public.reports where status = 'open'),
    'answered_wishes', (select count(distinct r.wish_id) from public.responses r
                         join public.wishes w on w.id = r.wish_id
                        where r.status = 'approved' and w.status = 'approved'),
    'daily', (select jsonb_agg(jsonb_build_object(
                'day', to_char(d.day, 'YYYY-MM-DD'),
                'wishes',    (select count(*) from public.wishes w    where w.created_at >= d.day and w.created_at < d.day + interval '1 day'),
                'responses', (select count(*) from public.responses r where r.created_at >= d.day and r.created_at < d.day + interval '1 day')
              ) order by d.day)
              from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') as d(day))
  );
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant  execute on all functions in schema public to service_role;
