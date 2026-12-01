-- Shared recording engagement. Only the authenticated Edge gateway can access raw rows.
create table public.wave26_recordings (
 id text primary key, title text not null, duration_seconds numeric not null check(duration_seconds>0), active boolean not null default true
);
create table public.wave26_reactions (
 id uuid primary key default gen_random_uuid(), track_id text not null references public.wave26_recordings(id),
 voter_hash text not null check(voter_hash ~ '^[a-f0-9]{64}$'), source_hash text not null check(source_hash ~ '^[a-f0-9]{64}$'),
 reaction smallint check(reaction in (-1,1)), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(track_id,voter_hash)
);
create index wave26_reactions_source on public.wave26_reactions(source_hash,created_at);
create table public.wave26_listens (
 id uuid primary key, track_id text not null references public.wave26_recordings(id),
 voter_hash text not null check(voter_hash ~ '^[a-f0-9]{64}$'), source_hash text not null check(source_hash ~ '^[a-f0-9]{64}$'),
 started_at timestamptz not null default now(), qualified_at timestamptz, counted_at timestamptz
);
create index wave26_listens_totals on public.wave26_listens(track_id) where counted_at is not null;
create index wave26_listens_recent on public.wave26_listens(track_id,voter_hash,counted_at desc) where counted_at is not null;
create index wave26_listens_source on public.wave26_listens(source_hash,started_at);
alter table public.wave26_recordings enable row level security;
alter table public.wave26_reactions enable row level security;
alter table public.wave26_listens enable row level security;
revoke all on public.wave26_recordings,public.wave26_reactions,public.wave26_listens from public,anon,authenticated;
grant select,insert,update,delete on public.wave26_recordings,public.wave26_reactions,public.wave26_listens to service_role;

create function public.wave26_summary(p_tracks text[],p_voter text default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_object_agg(r.id,jsonb_build_object(
  'likes',(select count(*) from public.wave26_reactions v where v.track_id=r.id and v.reaction=1),
  'dislikes',(select count(*) from public.wave26_reactions v where v.track_id=r.id and v.reaction=-1),
  'plays',(select count(*) from public.wave26_listens l where l.track_id=r.id and l.counted_at is not null),
  'mine',(select reaction from public.wave26_reactions v where v.track_id=r.id and v.voter_hash=p_voter),
  'reactionReceipt',(select id from public.wave26_reactions v where v.track_id=r.id and v.voter_hash=p_voter)
 )),'{}'::jsonb) from public.wave26_recordings r where r.active and r.id=any(p_tracks);
$$;
revoke all on function public.wave26_summary(text[],text) from public,anon,authenticated;
grant execute on function public.wave26_summary(text[],text) to service_role;

create function public.wave26_respond(p_action text,p_track text,p_voter text,p_source text,p_listen uuid default null,p_reaction smallint default null,p_seconds numeric default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare item public.wave26_recordings; attempt public.wave26_listens; minimum numeric; wait_seconds numeric; did_count boolean:=false;
begin
 select * into item from public.wave26_recordings where id=p_track and active;
 if item.id is null or p_voter is null or p_voter !~ '^[a-f0-9]{64}$' or p_source is null or p_source !~ '^[a-f0-9]{64}$' or p_action not in ('react','start','qualify') then raise exception 'INVALID_INPUT'; end if;
 perform pg_advisory_xact_lock(hashtextextended('wave26-source:'||p_source,0));
 perform pg_advisory_xact_lock(hashtextextended('wave26-recording:'||p_track||p_voter,0));
 if p_action='react' then
  if p_reaction is not null and p_reaction not in (-1,1) then raise exception 'INVALID_REACTION'; end if;
  if exists(select 1 from public.wave26_reactions where track_id=p_track and voter_hash=p_voter and updated_at>clock_timestamp()-interval '250 milliseconds') then raise exception 'SLOW_DOWN'; end if;
  if not exists(select 1 from public.wave26_reactions where track_id=p_track and voter_hash=p_voter) and (select count(*) from public.wave26_reactions where source_hash=p_source and created_at>now()-interval '1 day')>=3000 then raise exception 'RATE_LIMIT'; end if;
  insert into public.wave26_reactions(track_id,voter_hash,source_hash,reaction) values(p_track,p_voter,p_source,p_reaction)
   on conflict(track_id,voter_hash) do update set reaction=excluded.reaction,source_hash=excluded.source_hash,updated_at=clock_timestamp();
  return jsonb_build_object('totals',public.wave26_summary(array[p_track],p_voter));
 end if;
 if p_listen is null then raise exception 'INVALID_LISTEN'; end if;
 minimum:=least(30,item.duration_seconds/2);
 if p_action='start' then
  if not exists(select 1 from public.wave26_listens where id=p_listen) and ((select count(*) from public.wave26_listens where source_hash=p_source and started_at>now()-interval '1 minute')>=240 or (select count(*) from public.wave26_listens where source_hash=p_source and started_at>now()-interval '1 day')>=5000) then raise exception 'RATE_LIMIT'; end if;
  insert into public.wave26_listens(id,track_id,voter_hash,source_hash) values(p_listen,p_track,p_voter,p_source) on conflict(id) do nothing;
 end if;
 select * into attempt from public.wave26_listens where id=p_listen and track_id=p_track and voter_hash=p_voter;
 if attempt.id is null then raise exception 'INVALID_LISTEN'; end if;
 if p_action='start' then return jsonb_build_object('listen',attempt.id,'threshold',minimum,'qualified',attempt.qualified_at is not null); end if;
 if attempt.started_at<now()-interval '2 hours' then raise exception 'EXPIRED_LISTEN'; end if;
 if p_seconds is null or p_seconds<minimum or p_seconds>7200 then raise exception 'INSUFFICIENT_LISTENING'; end if;
 wait_seconds:=minimum-extract(epoch from clock_timestamp()-attempt.started_at);
 if wait_seconds>0 then return jsonb_build_object('retryAfter',ceil(wait_seconds),'qualified',false); end if;
 if attempt.qualified_at is null then
  did_count:=not exists(select 1 from public.wave26_listens where track_id=p_track and voter_hash=p_voter and counted_at>clock_timestamp()-interval '30 minutes');
  update public.wave26_listens set qualified_at=clock_timestamp(),counted_at=case when did_count then clock_timestamp() else null end where id=p_listen;
 else did_count:=attempt.counted_at is not null;
 end if;
 return jsonb_build_object('qualified',true,'counted',did_count,'playReceipt',attempt.id,'totals',public.wave26_summary(array[p_track],p_voter));
end;
$$;
revoke all on function public.wave26_respond(text,text,text,text,uuid,smallint,numeric) from public,anon,authenticated;
grant execute on function public.wave26_respond(text,text,text,text,uuid,smallint,numeric) to service_role;

insert into public.wave26_recordings(id,title,duration_seconds) values
('13-years-6dee29b5','13 Years',229.56),
('absolutely-94e25bdd','Absolutely',307.6),
('bri-throw-a8066010','Bri Throw',175.84),
('california-to-guadalajara-88d5c441','California to Guadalajara',373.08),
('cheeky-bastard-c001c300','Cheeky Bastard',201.6),
('come-find-us-c-7c1d215b','Come Find Us (C)',216.0),
('copy-that-f790c964','Copy That',214.88),
('do-it-by-hand-302d96cc','Do It By Hand',220.0),
('encore-une-fois-558b313a','Encore Une Fois',220.0),
('every-flag-becomes-a-doorway-4798e2b0','Every Flag Becomes a Doorway',182.073),
('everything-becomes-lore-c15efadd','Everything Becomes Lore',203.72),
('forty-six-at-seven-thirty-2702bc86','Forty-Six at Seven-Thirty',174.681),
('give-me-your-version-19ca6821','Give Me Your Version',242.96),
('golden-hour-138cf2dc','Golden Hour',263.92),
('good-news-from-the-future-f4d566b5','Good News From The Future',186.96),
('half-past-four-a3a1d395','Half Past Four',176.3),
('i-accept-443d97e9','I Accept',261.52),
('i-don-t-wanna-write-a-song-87cfc98e','I Don’t Wanna Write a Song',105.6),
('i-got-another-idea-4eccba0f','I Got Another Idea',231.2),
('i-know-a-place-39f4ba13','I Know A Place',244.76),
('i-know-a-place-1-a34b0bce','I Know A Place',204.96),
('i-m-not-fine-d66cb425','I''m Not Fine!!!!',214.92),
('jalisco-time-73fa009b','Jalisco Time',259.52),
('jump-the-fucking-fence-2e9d218e','Jump The Fucking Fence',180.219),
('just-listen-2edf541f','Just Listen',184.32),
('keep-the-things-we-haven-t-26362422','Keep the Things We Haven''t',256.72),
('la-maquina-del-tiempo-3c8c7954','La Máquina del Tiempo',84.76),
('la-m-quina-del-tiempo-94c3b279','La Máquina del Tiempo',386.64),
('la-plaza-san-roberto-5eba2822','La Plaza San Roberto',370.0),
('la-plaza-5272443a','La Plaza!',374.08),
('look-at-us-now-2fd61462','Look At Us Now',226.4),
('maintenance-da311724','Maintenance',173.714),
('matias-tienes-una-llamanda-4d31316d','Matias, Tienes una llamanda',207.08),
('mommy-daddy-ground-control-240ecd78','Mommy? Daddy? Ground Control.',286.8),
('m-chichis-9346b138','MáChiChis',176.76),
('neon-mirage-0df406f9','Neon Mirage',78.731),
('night-frequency-0e4a83ac','Night Frequency',99.48),
('no-subtitles-f378dcb6','No Subtitles',301.76),
('obviously-i-do-fab52e7c','Obviously, I Do',220.8),
('off-brand-heaven-3bd3ba31','Off-Brand Heaven',342.64),
('one-drink-behind-5bcf2bfc','One Drink Behind',196.8),
('one-more-place-before-home-6def4aeb','One More Place Before Home',385.24),
('one-quick-question-4b527791','One Quick Question',191.96),
('open-your-trap-1915d048','Open Your Trap',178.991),
('oui-si-yes-a9d35216','Oui Sí Yes',277.56),
('paris-disappears-dd2be174','Paris Disappears',63.138),
('perdon-pardon-sorry-f0f82622','Perdón / Pardon / Sorry',184.72),
('perreo-paraiso-cf8b5861','Perreo Paraíso',75.729),
('perreo-paraiso-1b7a69c8','Perreo Paraíso',115.618),
('picture-portal-7de3fcb4','Picture Portal',357.12),
('put-a-banner-on-it-2e32530c','Put a Banner on It',199.0),
('put-it-in-a-song-e36ba0eb','Put It In A Song',296.4),
('rave-hacker-3d6a6b34','Rave Hacker',221.6),
('right-where-you-belong-b2d79067','Right Where You Belong',259.88),
('same-babe-different-country-16b406ae','Same Babe, Different Country',358.8),
('same-babe-different-country-af12292c','Same Babe, Different Country',339.532),
('same-beat-same-ground-121f3953','Same Beat Same Ground',179.2),
('same-dumb-luck-819c15d9','Same Dumb Luck',170.527),
('say-it-again-f03585eb','Say It Again',290.819),
('shes-just-bri-eab89e6b','She’s Just Bri',235.04),
('six-step-program-137e02a9','Six-Step Program',225.28),
('six-step-program-b-3e486e22','Six-Step Program',213.68),
('still-loading-2a965f3c','Still Loading....',224.4),
('sun-god-q-burned-8cf689ee','Sun God, Q Burned',231.6),
('sunset-selectors-1f589110','Sunset Selectors',73.6),
('thank-you-we-really-mean-it-5b1e1701','THANK YOU (We Really Mean It)',212.24),
('the-music-that-raised-us-a002b2c7','The Music That Raised Us',479.96),
('the-night-talks-back-af989f75','The Night Talks Back',172.46),
('the-ones-ef2920e2','The Ones',213.96),
('the-people-you-keep-1e649ab7','The People You Keep',262.0),
('the-shape-of-fire-097b18bb','The Shape of Fire',290.72),
('the-spreadsheet-says-yes-f3155dfa','The Spreadsheet Says Yes',266.92),
('the-third-voice-33bc2921','The Third Voice',268.4),
('they-used-to-be-thoughts-94d1d3c6','They Used to Be Thoughts',340.0),
('thirteen-year-habit-422066d1','Thirteen Year Habit',181.002),
('this-is-what-i-mean-b3f23632','This Is What I Mean',241.2),
('this-moment-might-fe3f416f','This Moment Might',304.8),
('too-much-lore-736710c4','Too Much Lore',247.24),
('twelve-fake-therapists-7b51cb42','Twelve Fake Therapists',178.155),
('until-it-sounds-like-us-4bfeb91b','Until It Sounds Like Us',306.12),
('waiting-for-an-adult-341007ce','Waiting for an Adult',327.2),
('we-don-t-know-shit-0c89bcfc','We Don''t Know Shit',171.416),
('we-keep-getting-married-65e4b2e4','We Keep Getting Married',234.4),
('we-made-a-better-calculator-52ee6091','We Made a Better Calculator',210.88),
('we-said-we-were-leaving-629e1c07','We Said We Were Leaving',194.8),
('we-were-here-86bf0afa','We Were Here',263.96),
('welcome-to-our-world-929345b2','Welcome to Our World',271.96),
('were-pretty-good-at-this-dbb5b63f','We’re Pretty Good at This',181.28),
('what-s-mine-8ca86dfe','What''s Mine',210.72),
('when-the-house-is-ours-e329dd01','When the House Is Ours',341.48),
('when-the-house-is-ours-copy-2-73618f62','When the House Is Ours',276.68),
('where-the-noise-runs-out-c34f6e4f','Where the Noise Runs Out',362.92),
('whoever-you-walked-in-as-eb590b38','Whoever You Walked In As',179.331),
('wrong-way-right-place-08be54cd','Wrong Way, Right Place',178.756),
('ya-se-d2563530','Ya Sé',247.2),
('yellow-m-ms-6bc63be6','Yellow M&Ms',181.238),
('you-always-turn-up-7bb4784f','You Always Turn Up',251.96),
('you-couldn-t-even-beat-spurs-9e9c8b60','You Couldn''t Even Beat Spurs',341.88),
('you-didn-t-even-press-play-18dc9df6','You Didn''t Even Press Play',225.96),
('you-were-right-to-write-it-276f8e73','You Were Right to Write It',334.84),
('you-ve-always-been-that-girl-a124c0ba','You''ve Always Been That Girl',284.96),
('your-side-of-the-room-357e4bd6','Your Side of the Room',364.4),
('you-re-always-that-guy-e7a33ced','You’re Always That Guy',140.72),
('vuelta-y-candela-49399e3d','VUELTA Y CANDELA',85.04),
('la-ola-de-amor-f68cbe5a','La Ola de Amor',330.0),
('la-ola-de-amor-b126b48c','La Ola de Amor',224.56),
('come-as-you-are-32a2bbcc','Come As You Are',269.0),
('love-you-goodnight-ed514ff8','Love You, Goodnight',300.36),
('tomorrow-owes-you-one-03e6a2f8','Tomorrow Owes You One',243.96),
('welcome-to-la-ola-de-amor-d57ee850','Welcome to La Ola de Amor',394.8),
('welcome-to-la-ola-de-amor-4b3cfe97','Welcome to La Ola de Amor',398.36),
('come-as-you-are-602a610b','Come As You Are',288.64),
('come-find-us-348c415b','Come Find Us',215.0),
('the-ones-1e058e9e','The Ones',213.88),
('come-find-us-b-efbd5650','Come Find Us (B)',213.48),
('moth-kneeling-939194c7','Moth Kneeling',312.36),
('i-m-fine-43d64085','I''m Fine',215.6),
('htfdydt-798bbe12','HTFDYDT?',334.32);
