alter table public.ee_reflections_test
  add column reflection_date date,
  add column daily_checkin jsonb,
  add constraint ee_reflections_test_daily_checkin_format check (
    daily_checkin is null or (
      reflection_date is not null
      and jsonb_typeof(daily_checkin) = 'object'
      and coalesce(daily_checkin->>'version','') = '1'
      and octet_length(daily_checkin::text) <= 32768
    )
  );
create unique index ee_reflections_test_one_daily_checkin
  on public.ee_reflections_test (user_id, reflection_date)
  where daily_checkin is not null;
create index ee_reflections_test_owner_date
  on public.ee_reflections_test (user_id, reflection_date desc)
  where reflection_date is not null;
