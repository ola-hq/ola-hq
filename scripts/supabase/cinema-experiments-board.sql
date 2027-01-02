-- Reuse the existing protected community gateway and hashed-browser feedback system.
-- This is a board topic only; no film record, review or score is created.
insert into public.cinema_feedback_films(id) values ('archive-experiments') on conflict(id) do nothing;
