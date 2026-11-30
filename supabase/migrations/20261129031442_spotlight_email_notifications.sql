-- Spotlight emails: tell the team about a new submission, and tell the artist when staff approve or reject it.
-- Same pattern as notify_new_submission() / notify_submission_status() for playlist submissions:
-- the webhook secret comes from the vault, and a notification problem must never block a save.

create or replace function public.notify_new_spotlight()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare wh text;
begin
  begin
    select decrypted_secret into wh from vault.decrypted_secrets where name = 'webhook_secret' limit 1;
    perform net.http_post(
      url := 'https://rjivkemajotafjvtalol.supabase.co/functions/v1/notify-spotlight',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', wh),
      body := jsonb_build_object(
        'event', 'new',
        'id', new.id,
        'submitted_at', new.submitted_at,
        'payload', jsonb_build_object(
          'artist_name', new.artist_name,
          'email', new.email,
          'bio', new.bio,
          'featured_track_url', new.featured_track_url,
          'instagram_url', new.instagram_url,
          'photo_url', new.photo_url,
          'other_links', new.other_links,
          'notes', new.notes
        )
      )
    );
  exception when others then
    raise warning 'notify_new_spotlight failed: %', sqlerrm;
  end;
  return new;
end;
$function$;

create or replace function public.notify_spotlight_status()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare wh text;
begin
  -- The review note is internal, so it is not sent.
  begin
    select decrypted_secret into wh from vault.decrypted_secrets where name = 'webhook_secret' limit 1;
    perform net.http_post(
      url := 'https://rjivkemajotafjvtalol.supabase.co/functions/v1/notify-spotlight',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', wh),
      body := jsonb_build_object(
        'event', 'status',
        'id', new.id,
        'status', new.status,
        'payload', jsonb_build_object(
          'artist_name', new.artist_name,
          'email', new.email
        )
      )
    );
  exception when others then
    raise warning 'notify_spotlight_status failed: %', sqlerrm;
  end;
  return new;
end;
$function$;

drop trigger if exists on_spotlight_created on public.spotlight_submissions;
create trigger on_spotlight_created
  after insert on public.spotlight_submissions
  for each row execute function public.notify_new_spotlight();

drop trigger if exists on_spotlight_status_notify on public.spotlight_submissions;
create trigger on_spotlight_status_notify
  after update of status on public.spotlight_submissions
  for each row
  when (old.status is distinct from new.status and new.status in ('approved', 'rejected'))
  execute function public.notify_spotlight_status();
