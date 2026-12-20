-- ============================================================================
-- OGPANOOR RENTALS — Migration 0003: Cash Payment Status Recalculation
-- Keeps booking_status and payment_status strictly separate.
-- Security deposits ('deposit') are tracked separately from rental fare totals.
-- ============================================================================

create or replace function public.recalculate_booking_payment_status(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total_amount numeric(12, 2);
  v_rental_received numeric(12, 2);
  v_refunded numeric(12, 2);
  v_net_paid numeric(12, 2);
  v_new_status text;
begin
  select total_amount
  into v_total_amount
  from public.bookings
  where id = p_booking_id;

  if not found then
    return;
  end if;

  select
    coalesce(sum(case when payment_type in ('advance', 'rental_balance', 'full_payment') then amount else 0 end), 0),
    coalesce(sum(case when payment_type = 'refund' then amount else 0 end), 0)
  into v_rental_received, v_refunded
  from public.cash_payments
  where booking_id = p_booking_id
    and is_voided = false;

  v_net_paid := v_rental_received - v_refunded;

  if v_rental_received = 0 and v_refunded = 0 then
    v_new_status := 'unpaid';
  elsif v_net_paid <= 0 and v_refunded > 0 then
    v_new_status := 'refunded';
  elsif v_net_paid >= v_total_amount and v_total_amount > 0 then
    v_new_status := 'paid';
  elsif v_net_paid > 0 then
    v_new_status := 'partially_paid';
  else
    v_new_status := 'unpaid';
  end if;

  update public.bookings
  set payment_status = v_new_status
  where id = p_booking_id
    and payment_status is distinct from v_new_status;
end;
$$;

revoke all on function public.recalculate_booking_payment_status(uuid) from public, anon, authenticated;

-- Trigger on cash_payments insert/update/delete
create or replace function public.trg_fn_cash_payments_sync_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recalculate_booking_payment_status(old.booking_id);
    return old;
  end if;

  perform public.recalculate_booking_payment_status(new.booking_id);
  if tg_op = 'UPDATE' and old.booking_id is distinct from new.booking_id then
    perform public.recalculate_booking_payment_status(old.booking_id);
  end if;
  return new;
end;
$$;

revoke all on function public.trg_fn_cash_payments_sync_status() from public, anon, authenticated;

drop trigger if exists trg_cash_payments_sync_status on public.cash_payments;
create trigger trg_cash_payments_sync_status
  after insert or update or delete on public.cash_payments
  for each row execute function public.trg_fn_cash_payments_sync_status();

-- Trigger when a booking's total_amount changes (e.g., admin updates discount)
create or replace function public.trg_fn_booking_total_sync_payment_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.total_amount is distinct from old.total_amount then
    perform public.recalculate_booking_payment_status(new.id);
  end if;
  return new;
end;
$$;

revoke all on function public.trg_fn_booking_total_sync_payment_status() from public, anon, authenticated;

drop trigger if exists trg_booking_total_sync_payment_status on public.bookings;
create trigger trg_booking_total_sync_payment_status
  after update of total_amount on public.bookings
  for each row execute function public.trg_fn_booking_total_sync_payment_status();
