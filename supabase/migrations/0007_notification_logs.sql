-- ============================================================================
-- OGPANOOR RENTALS — Migration 0007: SMS Notification Logs (Additive Only)
-- Tracks SMS delivery status and enforces idempotency to prevent duplicates.
-- Zero destructive changes to existing tables.
-- ============================================================================

create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  event_type text not null check (
    event_type in ('booking_created', 'booking_confirmed', 'booking_cancelled', 'booking_completed')
  ),
  recipient_role text not null check (recipient_role in ('admin', 'customer')),
  recipient_phone text not null,
  provider text not null,
  provider_message_id text,
  status text not null check (status in ('pending', 'sent', 'failed', 'skipped')),
  error_message text,
  idempotency_key text not null unique,
  created_at timestamptz not null default timezone('utc', now()),
  sent_at timestamptz
);

create index if not exists idx_notification_logs_booking_id
  on public.notification_logs (booking_id, created_at desc);

alter table public.notification_logs enable row level security;

create policy "Admins can read notification logs"
  on public.notification_logs
  for select
  to authenticated
  using (public.is_admin());

-- Admin read-only via SSR; server writes use service_role
grant select on table public.notification_logs to authenticated;
