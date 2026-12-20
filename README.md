# OGPANOOR RENTALS

Full-stack car rental web application for managing a 5–10 vehicle fleet with cash-only payments, manual admin confirmation, and **free-tier deployment** (GitHub Free + Supabase Free + Vercel Hobby `*.vercel.app`).

## Tech Stack
- **Frontend & Server:** Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Validation:** Zod (shared schemas, strict server-side verification)
- **Database, Auth & Storage:** Supabase PostgreSQL (`@supabase/ssr`), Row Level Security (RLS), `btree_gist` exclusion constraint, public & private Storage buckets
- **Hosting:** GitHub Free + Vercel Hobby (no custom domain or paid APIs)

## Modules Implemented
1. Customer-facing responsive storefront with **continuous auto-scrolling homepage car showcase** (pause on hover/swipe/focus, arrow & swipe nav, Play/Pause toggle) (`/`, `/contact`)
2. Car listing & detail pages with real uploaded photo galleries (`/cars`, `/cars/[slug]`)
3. Availability checking & guest booking requests with optional private driving license upload (`/cars/[slug]`, `/booking/success/[ref]`)
4. **Persistent admin login** (30-day `httpOnly` secure cookies, automatic token refresh, dedicated Logout button, full route protection) (`/admin/login`)
5. Admin dashboard with live KPIs (`/admin`)
6. Car management CRUD + **multi-photo upload, reordering, cover selection & homepage visibility toggle** (`/admin/cars`)
7. Booking management & PostgreSQL `23P01` conflict protection (`/admin/bookings`)
8. Customer directory with 5-minute signed license URLs (`/admin/customers`)
9. Audit-safe cash payment tracking & automatic `payment_status` sync (`/admin/payments`, booking panel)
10. Expenses tracking, cash-basis revenue/profit reports & protected CSV export (`/admin/expenses`, `/admin/reports`, `/api/admin/reports/export`)

## Database Migrations
Apply in order via Supabase SQL Editor (see [`supabase/SETUP.md`](./supabase/SETUP.md)):
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_and_storage.sql`
3. `supabase/migrations/0003_cash_payment_status_trigger.sql`
4. `supabase/migrations/0004_car_homepage_visibility.sql`

## Quick Start
```powershell
cd "C:\my games\ogpanoor-rentals"
npm install
Copy-Item .env.example .env.local
# Fill Supabase credentials in .env.local
npm run dev
```

For the full **free-tier deployment guide, limits, and QA checklist**, see [`DEPLOYMENT.md`](./DEPLOYMENT.md).

## Key Guarantees
- **No overlapping confirmed bookings:** Enforced by PostgreSQL `EXCLUDE USING gist` with half-open `daterange(pickup_date, return_date, '[)')` (same-day turnover allowed).
- **Separate lifecycles:** `booking_status` and `payment_status` are tracked independently.
- **No leaked secrets:** `SUPABASE_SERVICE_ROLE_KEY` is guarded by `import "server-only"` and never exposed in client code.
- **RLS everywhere:** Enabled on all tables with recursion-safe `is_admin()` / `is_owner()` helpers.
