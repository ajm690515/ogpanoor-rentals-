-- Additive non-destructive column for customer rental type choice
alter table public.bookings
  add column if not exists rental_type text not null default 'without_driver'
  check (rental_type in ('with_driver', 'without_driver'));
