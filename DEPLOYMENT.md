# Free Deployment & Go-Live QA Checklist — OGPANOOR RENTALS

This application runs on **free-tier services only** (**no custom domain purchase** and **no paid APIs/services** without explicit approval).

---

## 1. Free-Tier Stack & Limits

| Service | Plan | What We Use | Key Free-Tier Limits |
| :--- | :--- | :--- | :--- |
| **GitHub** | Free | Source control & Vercel auto-deploys | Unlimited public/private repos; 2,000 Actions min/month |
| **Supabase** | Free | PostgreSQL 17, Auth, Storage (`car-images`, private `customer-documents`, private `business-documents`) | **500 MB** DB, **1 GB** file storage, **5 GB** egress/month, 50,000 MAU, max 2 active projects; **projects pause after 7 days of inactivity** |
| **Vercel** | Hobby | Next.js hosting & free `*.vercel.app` subdomain | **100 GB** bandwidth/month, serverless limits, Hobby plan intended for **personal/non-commercial** use (no automatic paid upgrade) |

> **Storage Tip (Stay Well Under 1 GB):** Compress car photos to ~150–400 KB WebP/JPEG before uploading. At 300 KB/photo × 6 photos/car × 10 cars = only **~18 MB** total (under 2% of Supabase Free's 1 GB quota).
>
> **Inactivity Tip:** Supabase Free pauses databases after 7 days without requests. Visiting the live site or Supabase dashboard occasionally keeps it awake.
>
> **SMS Note:** SMS automation is **disabled by default** (`SMS_ENABLED=false`) because SMS providers are paid services. Enable it only if you add your own provider credentials in server environment variables.
>
> **Custom Domain:** Not required — use Vercel's free `*.vercel.app` subdomain.

---

## 2. Local Verification

Run inside `C:\my games\ogpanoor-rentals`:

```powershell
Remove-Item -ErrorAction SilentlyContinue "src\components\admin\BookingNotesForm.tsx"
npm run typecheck
npm run lint
npm run build
```

---

## 3. Supabase Database Migrations (All 9 Applied on Live Project)

Project ref: `onmtddfjozpckfaeuvkj` (`eu-central-1`, PostgreSQL 17)

1. `0001_initial_schema.sql` — core tables + `btree_gist` half-open `[)` overlap exclusion constraint
2. `0002_rls_and_storage.sql` — RLS policies, `is_admin()` / `is_owner()`, PII-free RPCs, `car-images` & `customer-documents` buckets
3. `0003_cash_payment_status_trigger.sql` — automatic `bookings.payment_status` sync (excludes deposits)
4. `0004_car_homepage_visibility.sql` — `cars.show_on_homepage`
5. `0005_advisor_hardening.sql` — covering FK indexes & split permissive policies
6. `0006_data_api_grants.sql` — explicit least-privilege Data API grants
7. `0007_notification_logs.sql` — idempotent `notification_logs` table
8. `0008_km_pricing_and_settings.sql` — per-car KM pricing, `site_settings`, `get_car_availability_calendar` RPC
9. `0009_business_platform_upgrade.sql` — odometer/compliance dates, `cash_payments.idempotency_key`, `expenses.receipt_path` & new categories, `maintenance_records`, `booking_inspections`, immutable `admin_audit_logs`, private `business-documents` bucket

### Storage Buckets
- `car-images` — **Public** (5 MB, JPEG/PNG/WebP)
- `customer-documents` — **Private** (5 MB, JPEG/PNG/WebP/PDF)
- `business-documents` — **Private** (5 MB, JPEG/PNG/WebP/PDF)

---

## 4. Environment Variables (`.env.local` & Vercel Project Settings)

Required:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (**never** prefix with `NEXT_PUBLIC_`)
- `NEXT_PUBLIC_SITE_URL` (e.g. `https://<project>.vercel.app`)
- `NEXT_PUBLIC_APP_TIMEZONE=Asia/Kolkata`
- `NEXT_PUBLIC_CURRENCY_CODE=INR`

Optional SMS (leave disabled unless you configure a paid provider):
- `SMS_ENABLED=false`
- `SMS_PROVIDER` (`msg91` | `twilio` | `webhook`)
- `SMS_ADMIN_PHONE`
- Provider-specific secret key / auth token / template IDs (server-only)

---

## 5. GitHub Free & Vercel Hobby Deployment

```powershell
cd "C:\my games\ogpanoor-rentals"
git status
git init
git add .
git commit -m "OGPANOOR RENTALS production release"
git branch -M main
git remote add origin https://github.com/<your-username>/ogpanoor-rentals.git
git push -u origin main
```

> Double-check `.env.local` is **NOT** staged or committed (`.gitignore` excludes `.env*.local`).

Then in **Vercel**:
1. Import the GitHub repo on the **Hobby (Free)** plan (no custom domain needed).
2. Add the environment variables from Section 4 (Production & Preview).
3. Deploy and copy your assigned `https://<project>.vercel.app` URL.
4. In Supabase → **Authentication → URL Configuration**, set **Site URL** to your Vercel URL.

---

## 6. Pre-Launch Functional & Security QA Checklist

### Customer-Facing Mobile Website (`#030407` / `#1558C9` / `#D4FF24`)
- [ ] Branded **OGPANOOR RENTALS** splash animation plays and transitions cleanly within ~3.4s (**Skip** button works immediately).
- [ ] Homepage shows **real available fleet only** — maintenance (`Maruti Baleno Alpha`) and unpublished (`Toyota Innova Crysta`) cars never appear.
- [ ] **5 SEATER** and **7 SEATER** category buttons dynamically display matching available vehicles.
- [ ] **Available Now**, **Not Currently Rented**, and **Available Today** reflect real Supabase availability.
- [ ] `/cars/[slug]` displays dark swipe gallery, specs, KM pricing, and monthly availability calendar:
  - Available dates highlighted in Neon Lime (`#D4FF24`)
  - Booked dates muted grey & disabled (same-day turnover return allowed)
  - Maintenance dates muted amber & disabled
  - Selected dates Primary Blue (`#1558C9`)
- [ ] Selecting available dates reveals the inline 4-field guest booking form (no login required), re-validates on the server, and redirects to `/booking/success/[ref]`.
- [ ] Zero customer PII (names, phones) exposed publicly.

### Admin Portal (`/admin/*`)
- [ ] Signed-out users redirect to `/admin/login`; `/api/admin/reports/export` & `/api/admin/collections/export` return `401`.
- [ ] Admin login persists across browser restarts; **Logout** ends session.
- [ ] `/admin/cars`: upload real photos for remaining fleet vehicles, set cover photo, toggle catalog/homepage visibility, edit KM pricing.
- [ ] `/admin`: all 14 live KPIs + 30-day/overdue reminders strip load from Supabase.
- [ ] `/admin/calendar`: Month/Week/Day views, overdue & upcoming returns strip, filterable booking list below.
- [ ] `/admin/bookings/[id]`: confirm/cancel/complete workflow, overlap `23P01` protection, pickup/return inspection checklists with private photos & extra-KM calc.
- [ ] `/admin/collections`: record partial cash payment, duplicate `idempotency_key` blocked, CSV export works.
- [ ] `/admin/fleet`, `/admin/maintenance`, `/admin/expenses` (receipt upload + 5m signed link), `/admin/reports` (Daily/Weekly/Monthly/Yearly presets, utilization, Print/PDF & CSV), `/admin/customers` (balances & payment history).
- [ ] `admin_audit_logs` records important admin actions and cannot be updated/deleted by `authenticated`.
