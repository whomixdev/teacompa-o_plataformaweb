create table if not exists public.community_feedback (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 display_name text not null check (char_length(btrim(display_name)) between 2 and 60),
 ease text not null check (ease in ('Fácil','Regular','Difícil')),
 body text not null check (char_length(btrim(body)) between 10 and 1000),
 created_at timestamptz not null default now()
);
create index if not exists community_feedback_created_idx on public.community_feedback(created_at desc);
create index if not exists community_feedback_author_idx on public.community_feedback(author_id);
alter table public.community_feedback enable row level security;
revoke all on public.community_feedback from public, anon, authenticated;
grant select(id,display_name,ease,body,created_at) on public.community_feedback to anon,authenticated;
grant insert(display_name,ease,body) on public.community_feedback to authenticated;
create policy community_feedback_read on public.community_feedback for select to anon, authenticated using (true);
create policy community_feedback_publish on public.community_feedback for insert to authenticated with check (auth.uid() = author_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false);
