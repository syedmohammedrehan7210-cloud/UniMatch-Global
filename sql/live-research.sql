
create table public.live_course_profiles (
 source_url text primary key,
 institution_id bigint not null references public.institutions(id),
 institution_name text not null, course_name text not null, academic_year text not null,
 student_category text not null, tuition_amount numeric not null check(tuition_amount>0),
 currency text not null, duration_years integer not null check(duration_years>0),
 checked_on date not null, evidence_note text not null,
 last_automated_check timestamptz,
 research_status text not null default 'queued' check (research_status in ('queued','needs_review','no_structured_course_found','robots_disallowed','fetch_failed')),
 candidate_count integer not null default 0,
 review_required boolean not null default false
);
create index live_course_profiles_institution_idx on public.live_course_profiles(institution_id);
alter table public.live_course_profiles enable row level security;
revoke all on public.live_course_profiles from public,anon,authenticated;
grant select on public.live_course_profiles to anon,authenticated;
create policy "Read published pilot course records" on public.live_course_profiles for select to anon,authenticated using (true);
grant select,update on public.live_course_profiles to service_role;

create table public.research_checks (
 id bigint generated always as identity primary key,
 source_url text not null references public.live_course_profiles(source_url),
 checked_at timestamptz not null,
 status text not null check(status in ('needs_review','no_structured_course_found','robots_disallowed','fetch_failed')),
 sha256 text,
 candidate_count integer not null default 0,
 error text,
 github_run_id text not null,
 unique(source_url,github_run_id)
);
alter table public.research_checks enable row level security;
revoke all on public.research_checks from public,anon,authenticated;
grant select,insert on public.research_checks to service_role;
grant usage,select on sequence public.research_checks_id_seq to service_role;
grant select,insert on public.course_candidates to service_role;
grant usage,select on sequence public.course_candidates_id_seq to service_role;
create unique index course_candidates_snapshot_idx on public.course_candidates(source_url,course_name,source_sha256);

create or replace function public.ingest_research_results(results jsonb, run_id text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare item jsonb; c jsonb; profile public.live_course_profiles%rowtype; checked timestamptz; hash text; st text; inserted integer; processed integer:=0; prev_hash text; n integer;
begin
 if jsonb_typeof(results) <> 'array' or jsonb_array_length(results) not between 1 and 2 or length(run_id) > 40 or run_id !~ '^[0-9]+:[0-9]+$' then raise exception 'invalid batch'; end if;
 for item in select value from jsonb_array_elements(results) loop
  select * into strict profile from public.live_course_profiles where source_url=item->>'source_url';
  checked := (item->>'checked_at')::timestamptz;
  if checked > now()+interval '5 minutes' or checked < now()-interval '1 day' then raise exception 'invalid check timestamp'; end if;
  st := item->>'status'; hash:=item->>'sha256';
  if st not in ('needs_review','no_structured_course_found','robots_disallowed','fetch_failed') then raise exception 'invalid status'; end if;
  if hash is not null and hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid content digest'; end if;
  if jsonb_typeof(item->'courses') <> 'array' or jsonb_array_length(item->'courses') > 10 then raise exception 'invalid candidate list'; end if;
  n := jsonb_array_length(item->'courses');
  if n>0 and (hash is null or st <> 'needs_review') then raise exception 'invalid candidate status'; end if;
  select sha256 into prev_hash from public.research_checks where source_url=profile.source_url and sha256 is not null order by checked_at desc,id desc limit 1;
  insert into public.research_checks(source_url,checked_at,status,sha256,candidate_count,error,github_run_id)
  values(profile.source_url,checked,st,hash,n,left(item->>'error',300),run_id) on conflict(source_url,github_run_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted=0 then continue; end if;
  for c in select value from jsonb_array_elements(item->'courses') loop
   if coalesce(length(c->>'name'),0) not between 1 and 300 or jsonb_typeof(c->'raw_structured_data') <> 'object' then raise exception 'invalid course'; end if;
   insert into public.course_candidates(institution_id,course_name,source_url,fetched_at,source_sha256,raw_structured_data,status)
   values(profile.institution_id,c->>'name',profile.source_url,checked,hash,c->'raw_structured_data','needs_review') on conflict(source_url,course_name,source_sha256) do nothing;
  end loop;
  update public.live_course_profiles set last_automated_check=checked,research_status=st,candidate_count=n,
  review_required=review_required or st='needs_review' or (hash is not null and (prev_hash is null or hash<>prev_hash)) 
  where source_url=profile.source_url and (last_automated_check is null or checked>=last_automated_check);
  processed:=processed+1;
 end loop;
 return jsonb_build_object('processed',processed);
end $$;
revoke execute on function public.ingest_research_results(jsonb,text) from public,anon,authenticated;
grant execute on function public.ingest_research_results(jsonb,text) to service_role;
