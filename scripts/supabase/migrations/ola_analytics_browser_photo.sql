-- Additive feature; existing events, original RPC and host authentication stay intact.
begin;
create table public.ola_analytics_browser_labels (
 visitor_id uuid primary key,
 category text not null check (category in ('owner','internal','test','unclassified')),
 verified_at timestamptz not null default now()
);
alter table public.ola_analytics_browser_labels enable row level security;
revoke all on public.ola_analytics_browser_labels from public, anon, authenticated;
grant select, insert, update, delete on public.ola_analytics_browser_labels to service_role;
comment on table public.ola_analytics_browser_labels is 'Explicit owner-admin verified browser categories; never identity or authorization. Unmatched browsers remain unclassified.';

create view public.ola_analytics_classified_events with (security_invoker=true) as
 select e.*,coalesce(l.category,'unclassified') as traffic_category
 from public.ola_analytics_events e left join public.ola_analytics_browser_labels l using(visitor_id);
revoke all on public.ola_analytics_classified_events from public, anon, authenticated;
grant select on public.ola_analytics_classified_events to service_role;

-- Extend the actual existing CHECK expression instead of replacing any accepted event types.
do $$
declare check_name text; check_def text;
begin
 if (select count(*) from pg_constraint c where c.conrelid='public.ola_analytics_events'::regclass and c.contype='c'
     and c.conkey=array[(select attnum from pg_attribute where attrelid=c.conrelid and attname='event_name')]::smallint[])<>1 then
  raise exception 'Expected exactly one single-column event_name CHECK; no change applied';
 end if;
 select c.conname,pg_get_constraintdef(c.oid) into check_name,check_def from pg_constraint c
 where c.conrelid='public.ola_analytics_events'::regclass and c.contype='c'
 and c.conkey=array[(select attnum from pg_attribute where attrelid=c.conrelid and attname='event_name')]::smallint[];
 if check_def not like '%photo_view%' then
  execute format('alter table public.ola_analytics_events drop constraint %I',check_name);
  execute format('alter table public.ola_analytics_events add constraint %I check (%s OR event_name=''photo_view'')',check_name,substr(check_def,7));
 end if;
end $$;

create function public.ola_analytics_audience_report(report_days integer default 30,report_scope text default 'all',report_audience text default 'unclassified')
returns jsonb language sql stable security invoker set search_path=public as $$
 with scoped as materialized (
  select * from public.ola_analytics_classified_events
  where not is_test and occurred_at>=now()-make_interval(days=>least(greatest(report_days,1),90))
  and case
   when report_scope='all' then true
   when report_scope='hq' then surface like 'hq_%'
   when report_scope='loda' then surface like 'loda_%'
   when report_scope in ('hq_site','hq_app','loda_site','loda_app','loda_app_entrance') then surface=report_scope
   when report_scope='polaroid' then (path like '/ola-hq/our-polaroid-project/%' or path like '/ola-hq/our-polaroid-wave/%')
   else path like case report_scope
    when 'wedding' then '/ola-hq/la-ola-de-amor/%' when 'cinema' then '/ola-hq/la-ola-cinema-club/%'
    when 'polaroid' then '/ola-hq/our-polaroid-project/%' when 'blockbuster' then '/ola-hq/blockbuster-wave/%'
    when 'wave26' then '/ola-hq/wave-26%' when 'fpl' then '/ola-hq/fpl-wave%' when 'simulation' then '/ola-hq/simulation-wave/%'
    when 'gdb' then '/ola-hq/gdb-wave%' when 'arsenal' then '/ola-hq/arsenal-wave%' when 'offbrand' then '/ola-hq/offbrand-wave%'
    when 'willpwr' then '/ola-hq/willpwr-wave%' when 'wuwei' then '/ola-hq/wu-wei-wave%' when 'capybara' then '/ola-hq/capybara-wave%'
    when 'aios' then '/ola-hq/ai/%' when 'tools' then '/ola-hq/tools%' when 'archive' then '/ola-hq/archive%' else null end
  end
 ), events as materialized (
  select * from scoped where report_audience='all' or traffic_category=report_audience
 ), summary as (
  select count(distinct visitor_id) filter(where event_name='page_view') visitors,
   count(distinct session_id) filter(where event_name='page_view') visits,
   count(*) filter(where event_name='page_view') page_views,count(*) filter(where event_name='click') clicks,
   count(distinct visitor_id) filter(where event_name='page_view' and surface in ('hq_app','loda_app')) app_visitors,
   count(distinct session_id) filter(where event_name='page_view' and mode='standalone') installed_app_visits,
   count(*) filter(where event_name='app_install') observed_installs,
   count(*) filter(where event_name='photo_view') photo_views,
   count(distinct visitor_id) filter(where event_name='photo_view') photo_reach from events
 ), pages as (select path,count(*) views,count(distinct visitor_id) visitors from events where event_name='page_view' group by path order by views desc,path limit 50),
 clicks as (select path,target,label,count(*) clicks from events where event_name='click' group by path,target,label order by clicks desc,path,target,label limit 50),
 days as (select (occurred_at at time zone 'America/Mexico_City')::date AS day,
  count(distinct visitor_id) filter(where event_name='page_view') visitors,count(*) filter(where event_name='page_view') views,
  count(*) filter(where event_name='click') clicks from events group by 1 order by 1),
 surfaces as (select surface,count(distinct visitor_id) filter(where event_name='page_view') visitors,count(*) filter(where event_name='page_view') views from events group by surface order by views desc,surface),
 sources as (select referrer_host,count(distinct visitor_id) visitors from events where event_name='page_view' and referrer_host<>'' group by referrer_host order by visitors desc,referrer_host limit 20),
 audiences as (select traffic_category category,count(distinct visitor_id) filter(where event_name='page_view') browsers,
  count(distinct session_id) filter(where event_name='page_view') sessions,count(*) filter(where event_name='page_view') views from scoped group by traffic_category order by traffic_category),
 photos as (select target collection_id,label photo_id,count(*) views,count(distinct visitor_id) browser_reach
  from events where event_name='photo_view' group by target,label order by views desc,target,label limit 100)
 select jsonb_build_object('summary',(select to_jsonb(summary) from summary),
  'pages',coalesce((select jsonb_agg(pages) from pages),'[]'::jsonb),'clicks',coalesce((select jsonb_agg(clicks) from clicks),'[]'::jsonb),
  'days',coalesce((select jsonb_agg(days) from days),'[]'::jsonb),'surfaces',coalesce((select jsonb_agg(surfaces) from surfaces),'[]'::jsonb),
  'sources',coalesce((select jsonb_agg(sources) from sources),'[]'::jsonb),'audiences',coalesce((select jsonb_agg(audiences) from audiences),'[]'::jsonb),
  'photos',coalesce((select jsonb_agg(photos) from photos),'[]'::jsonb),'photo_rows_limit',100,
  'tracking_started',(select min(occurred_at) from events),'generated_at',now(),
  'days_requested',least(greatest(report_days,1),90),'scope',report_scope,'audience',report_audience);
$$;
revoke all on function public.ola_analytics_audience_report(integer,text,text) from public,anon,authenticated;
grant execute on function public.ola_analytics_audience_report(integer,text,text) to service_role;
commit;
