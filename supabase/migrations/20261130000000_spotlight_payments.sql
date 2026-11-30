-- Spotlight packages: paid checkout + saved drafts.
-- NOT APPLIED YET. Review, then apply once (Supabase MCP or SQL editor).
--
-- 1. spotlight_drafts: one saved draft per artist (plan, step, form data).
--    Steps are 0 package, 1 song, 2 details, 3 pay.
-- 2. spotlight_submissions: new `package` column and an `awaiting_payment` status.
--    A row is created when the artist reaches the Pay step. It becomes `open`
--    (ready for staff review) only when its payment is marked paid, by the trigger below.
-- 3. payments: `spotlight_id` links a payment to a spotlight submission.
--
-- The price is never taken from the browser: the paystack-spotlight Edge Function
-- reads `package` from the row and looks the price up on the server.
--
-- ALREADY APPLIED an earlier version of this file? Run only this to allow the 4th step:
--   alter table public.spotlight_drafts drop constraint spotlight_drafts_step_check;
--   alter table public.spotlight_drafts add constraint spotlight_drafts_step_check check (step between 0 and 3);

-- ---------- 1. Drafts ----------
create table public.spotlight_drafts (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  package    text check (package in ('blip', 'sweep', 'beacon')),
  step       smallint not null default 0 check (step between 0 and 3),
  data       jsonb not null default '{}'::jsonb check (pg_column_size(data) < 20000),
  updated_at timestamptz not null default now()
);

alter table public.spotlight_drafts enable row level security;

create policy "spotlight drafts: own select" on public.spotlight_drafts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "spotlight drafts: own insert" on public.spotlight_drafts
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "spotlight drafts: own update" on public.spotlight_drafts
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "spotlight drafts: own delete" on public.spotlight_drafts
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- 2. Submissions ----------
alter table public.spotlight_submissions
  add column package text check (package in ('blip', 'sweep', 'beacon'));

alter table public.spotlight_submissions
  drop constraint spotlight_submissions_status_check;
alter table public.spotlight_submissions
  add constraint spotlight_submissions_status_check
  check (status in ('awaiting_payment', 'open', 'approved', 'rejected', 'resolved'));

-- Artists now insert (and may correct) only unpaid rows. Staff review rows once paid.
drop policy "spotlight: artists insert own" on public.spotlight_submissions;
create policy "spotlight: artists insert own"
  on public.spotlight_submissions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'awaiting_payment'
    and package is not null
    and reviewed_at is null
    and reviewed_by is null
    and review_note is null
  );

create policy "spotlight: artists edit unpaid own"
  on public.spotlight_submissions for update to authenticated
  using (user_id = (select auth.uid()) and status = 'awaiting_payment')
  with check (
    user_id = (select auth.uid())
    and status = 'awaiting_payment'
    and package is not null
    and reviewed_at is null
    and reviewed_by is null
    and review_note is null
  );

-- ---------- 3. Payments ----------
alter table public.payments
  add column spotlight_id uuid references public.spotlight_submissions (id) on delete set null;
create index payments_spotlight_idx on public.payments (spotlight_id);

-- When a spotlight payment is marked paid, release the submission to staff review
-- and clear the artist's draft. Runs whichever path marks it paid (webhook or verify).
create or replace function public.spotlight_payment_paid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'paid' and old.status is distinct from 'paid' and new.spotlight_id is not null then
    update public.spotlight_submissions
       set status = 'open', submitted_at = now()
     where id = new.spotlight_id and status = 'awaiting_payment';
    delete from public.spotlight_drafts where user_id = new.user_id;
  end if;
  return new;
end;
$$;

create trigger payments_spotlight_paid
  after update of status on public.payments
  for each row execute function public.spotlight_payment_paid();
