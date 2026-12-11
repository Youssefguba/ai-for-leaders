-- One row per visit (a browser tab's session on the site, across pages).
-- Rows are written only by the `track-visit` Edge Function with the service role,
-- which also stamps the IP and country from the request. The public key cannot
-- read or write this table; view it from the Supabase dashboard.

create table public.visits (
  id               uuid primary key,              -- generated in the browser, per visit
  visitor_id       uuid not null,                 -- generated once per browser, kept in localStorage
  visit_number     int  not null default 1,       -- 1 = first visit from this browser
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  -- Network (filled in by the Edge Function, not the browser)
  ip               text,
  country          text,

  -- Device
  user_agent       text,
  is_bot           boolean not null default false,
  device_type      text,                          -- mobile | tablet | desktop
  os               text,
  os_version       text,
  browser          text,
  browser_version  text,
  touch            boolean,
  screen_w         int,
  screen_h         int,
  viewport_w       int,
  viewport_h       int,
  pixel_ratio      numeric,
  cpu_cores        int,
  device_memory_gb numeric,
  connection_type  text,

  -- Visitor settings
  language         text,
  languages        text[],
  timezone         text,
  site_lang        text,                          -- ar | en, as shown on the site
  theme            text,                          -- light | dark

  -- Where they came from
  referrer         text,
  landing_url      text,
  landing_path     text,
  utm_source       text,
  utm_medium       text,
  utm_campaign     text,
  utm_term         text,
  utm_content      text,

  -- Timing
  started_at       timestamptz not null,
  last_seen_at     timestamptz not null,
  duration_ms      bigint not null default 0,     -- from arrival to the last activity
  active_ms        bigint not null default 0,     -- time the tab was actually visible
  max_scroll_pct   int    not null default 0,

  -- Behaviour
  pages            jsonb not null default '[]',   -- [{path, at}]
  sections         jsonb not null default '{}',   -- {section_id: visible_ms}
  section_order    text[] not null default '{}',  -- sections in the order first seen
  clicks           jsonb not null default '[]',   -- [{kind, label, href, section, at}]
  apply_clicked    boolean not null default false,
  apply_clicks     int not null default 0,
  first_apply_source text,                        -- where the first apply click was (nav, top, details, apply, sticky...)
  form_started     boolean not null default false,
  form_submitted   boolean not null default false
);

create index visits_created_at_idx on public.visits (created_at desc);
create index visits_visitor_idx on public.visits (visitor_id);

alter table public.visits enable row level security;
revoke all on public.visits from anon, authenticated;
-- No policies: only the service role (Edge Function, dashboard) can touch it.

-- Link an application to the visit it came from.
alter table public.applications add column visit_id uuid;
grant insert (visit_id) on public.applications to anon;
