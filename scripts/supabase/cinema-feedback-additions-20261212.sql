-- Append only the five owner-approved December12 reviews; no visitor data changes.
insert into public.cinema_feedback_films(id) values
 ('club-november-1963'), ('club-above-the-below'), ('club-the-gallerist'), ('club-josephine'), ('club-the-holiday')
on conflict(id) do nothing;
