-- Guest favorites are write-only through the Edge Function. Raw rows are never public.
create table public.polaroid_favorite_photos (
 photo_key text primary key check(photo_key like 'our-polaroid-project/%'),
 title text not null, collection text not null, photo_url text not null, collection_url text not null
);
create table public.polaroid_favorites (
 visitor_hash text not null check(visitor_hash ~ '^[a-f0-9]{64}$'),
 photo_key text not null references public.polaroid_favorite_photos(photo_key),
 display_name text not null default '' check(char_length(display_name)<=60),
 favorite boolean not null,
 updated_at timestamptz not null default now(),
 primary key(visitor_hash,photo_key)
);
create table public.polaroid_favorite_activity (
 request_id uuid primary key,
 visitor_hash text not null check(visitor_hash ~ '^[a-f0-9]{64}$'),
 source_hash text not null check(source_hash ~ '^[a-f0-9]{64}$'),
 photo_key text not null references public.polaroid_favorite_photos(photo_key),
 display_name text not null default '' check(char_length(display_name)<=60),
 favorite boolean not null,
 consent_version integer not null check(consent_version=1),
 occurred_at timestamptz not null default now()
);
alter table public.polaroid_favorite_photos enable row level security;
alter table public.polaroid_favorites enable row level security;
alter table public.polaroid_favorite_activity enable row level security;
revoke all on public.polaroid_favorite_photos,public.polaroid_favorites,public.polaroid_favorite_activity from public,anon,authenticated;
grant select,insert,update on public.polaroid_favorite_photos,public.polaroid_favorites,public.polaroid_favorite_activity to service_role;
create index polaroid_favorite_activity_source_time on public.polaroid_favorite_activity(source_hash,occurred_at);
create index polaroid_favorite_activity_visitor_time on public.polaroid_favorite_activity(visitor_hash,occurred_at);
create index polaroid_favorites_updated on public.polaroid_favorites(updated_at desc);
create function public.polaroid_save_favorite(p_request uuid,p_visitor text,p_source text,p_photo text,p_name text,p_favorite boolean,p_consent integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare old public.polaroid_favorites; prior public.polaroid_favorite_activity;
begin
 if p_request is null or p_visitor is null or p_source is null or p_visitor !~ '^[a-f0-9]{64}$' or p_source !~ '^[a-f0-9]{64}$' or p_name is null or char_length(p_name)>60 or p_favorite is null or p_consent is distinct from 1 or not exists(select 1 from public.polaroid_favorite_photos where photo_key=p_photo) then raise exception 'INVALID_INPUT'; end if;
 perform pg_advisory_xact_lock(hashtextextended('polaroid-source:'||p_source,0));
 perform pg_advisory_xact_lock(hashtextextended('polaroid-visitor:'||p_visitor,0));
 select * into prior from public.polaroid_favorite_activity where request_id=p_request;
 if found then
  if prior.visitor_hash<>p_visitor or prior.photo_key<>p_photo or prior.favorite<>p_favorite then raise exception 'INVALID_RETRY'; end if;
  return jsonb_build_object('saved',true,'favorite',prior.favorite);
 end if;
 if (select count(*) from public.polaroid_favorite_activity where visitor_hash=p_visitor and occurred_at>now()-interval '1 minute')>=120 or (select count(*) from public.polaroid_favorite_activity where source_hash=p_source and occurred_at>now()-interval '1 day')>=5000 then raise exception 'RATE_LIMIT'; end if;
 select * into old from public.polaroid_favorites where visitor_hash=p_visitor and photo_key=p_photo;
 if old.favorite is not distinct from p_favorite and old.display_name=p_name then return jsonb_build_object('saved',true,'favorite',p_favorite); end if;
 insert into public.polaroid_favorites(visitor_hash,photo_key,display_name,favorite) values(p_visitor,p_photo,p_name,p_favorite) on conflict(visitor_hash,photo_key) do update set display_name=excluded.display_name,favorite=excluded.favorite,updated_at=now();
 insert into public.polaroid_favorite_activity(request_id,visitor_hash,source_hash,photo_key,display_name,favorite,consent_version) values(p_request,p_visitor,p_source,p_photo,p_name,p_favorite,p_consent);
 return jsonb_build_object('saved',true,'favorite',p_favorite);
end;
$$;
revoke all on function public.polaroid_save_favorite(uuid,text,text,text,text,boolean,integer) from public,anon,authenticated;
grant execute on function public.polaroid_save_favorite(uuid,text,text,text,text,boolean,integer) to service_role;
