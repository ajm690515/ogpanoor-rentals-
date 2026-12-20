# Supabase Setup Guide (Phase 2)

1. **Create a Supabase project** at [supabase.com](https://supabase.com).
2. **Run the migrations** in order in the Supabase SQL Editor (or via Supabase CLI `supabase db push`):
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_storage.sql`
   - `supabase/migrations/0003_cash_payment_status_trigger.sql`
   - `supabase/migrations/0004_car_homepage_visibility.sql`
   - `supabase/migrations/0005_advisor_hardening.sql`
   - `supabase/migrations/0006_data_api_grants.sql`
   - `supabase/migrations/0007_notification_logs.sql`
   - `supabase/migrations/0008_km_pricing_and_settings.sql`
3. **Create your first admin user**:
   - In Supabase Dashboard → **Authentication → Users → Add user**, create an email/password account (enable *Auto Confirm User*).
   - Copy the new user's UUID and run in the SQL Editor:
     ```sql
     insert into public.admin_profiles (id, full_name, role, is_active)
     values ('<PASTE-USER-UUID-HERE>', 'OGPANOOR Owner', 'owner', true);
     ```
4. **Configure `.env.local`** (copy from `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL` — Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Project `anon` public key
   - `SUPABASE_SERVICE_ROLE_KEY` — Project `service_role` secret key (**server-only**, never expose with `NEXT_PUBLIC_`)
5. **Install updated dependencies & run**:
   ```powershell
   npm install
   npm run dev
   ```
   Visit `http://localhost:3000/admin/login` to sign in. Unauthenticated visits to `/admin` automatically redirect to `/admin/login`.
