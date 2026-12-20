-- Review-only database starter. No public policies or automated publishing.
create table if not exists public.institutions (
 id bigint generated always as identity primary key,
 name text not null, country text, official_url text,
 status text not null default 'directory_only',
 unique(name,country)
);
create table if not exists public.course_candidates (
 id bigint generated always as identity primary key,
 institution_id bigint references public.institutions(id),
 course_name text not null, source_url text not null,
 fetched_at timestamptz not null, source_sha256 text,
 raw_structured_data jsonb not null default '{}'::jsonb,
 status text not null default 'needs_review' check(status in ('needs_review','rejected','reviewed'))
);
create table if not exists public.course_facts (
 id bigint generated always as identity primary key,
 candidate_id bigint not null references public.course_candidates(id),
 field_name text not null, field_value jsonb not null,
 academic_year text, student_category text, currency text,
 source_url text not null, evidence_excerpt text not null,
 checked_at timestamptz not null, reviewed_at timestamptz,
 status text not null default 'needs_review' check(status in ('needs_review','verified','stale','rejected')),
 check(status <> 'verified' or reviewed_at is not null)
);
alter table public.institutions enable row level security;
alter table public.course_candidates enable row level security;
alter table public.course_facts enable row level security;

-- Index foreign keys for efficient research and evidence lookups.
create index if not exists course_candidates_institution_id_idx on public.course_candidates(institution_id);
create index if not exists course_facts_candidate_id_idx on public.course_facts(candidate_id);
-- The pilot is private until we intentionally design a verified publishing API.
revoke all on table public.institutions, public.course_candidates, public.course_facts from anon, authenticated, public;
