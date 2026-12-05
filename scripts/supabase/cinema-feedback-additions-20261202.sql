insert into public.cinema_feedback_films(id) values ('club-i-play-rocky') on conflict(id) do nothing;

-- Behemoth prepared December5; apply only with the reviewed website release.
insert into public.cinema_feedback_films(id) values ('club-behemoth') on conflict(id) do nothing;
