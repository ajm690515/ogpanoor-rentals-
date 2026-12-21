-- ============================================================================
-- OGPANOOR RENTALS — Migration 0014: WhatsApp Delivery Tracking (Additive Only)
-- Adds channel + Meta webhook delivery confirmation columns to notification_logs.
-- Zero changes to bookings, customers, cars, cash_payments, or existing rows.
-- ============================================================================

alter table public.notification_logs
  add column if not exists channel text not null default 'sms';

alter table public.notification_logs
  add column if not exists delivered_at timestamptz;

alter table public.notification_logs
  add column if not exists read_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'notification_logs_channel_check'
      and conrelid = 'public.notification_logs'::regclass
  ) then
    alter table public.notification_logs
      add constraint notification_logs_channel_check
      check (channel in ('sms', 'whatsapp'));
  end if;
end $$;

alter table public.notification_logs
  drop constraint if exists notification_logs_status_check;

alter table public.notification_logs
  add constraint notification_logs_status_check
  check (
    status in ('pending', 'accepted', 'sent', 'delivered', 'read', 'failed', 'skipped')
  );

create index if not exists idx_notification_logs_provider_msg_id
  on public.notification_logs (provider_message_id)
  where provider_message_id is not null;
