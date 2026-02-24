# Classroom Reservation System — Complete Setup Guide

## Prerequisites

| Tool | Purpose |
|---|---|
| [Supabase account](https://supabase.com) | PostgreSQL database + Auth + RLS |
| [Node.js 18+](https://nodejs.org) | Next.js runtime |
| [VS Code](https://code.visualstudio.com) | Editor |

---

## 1. Create a Supabase Project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New Project**
2. Fill in:
   - **Name**: `reservation-system` (or whatever you like)
   - **Database Password**: save this somewhere safe
   - **Region**: pick the closest to your school
3. Wait ~2 minutes for the project to finish provisioning

### Initial Settings

| Setting | Where | What to do |
|---|---|---|
| **Email confirmations** | Authentication → Providers → Email | Turn **OFF** "Confirm email" for testing (turn it back ON for production) |
| **Site URL** | Authentication → URL Configuration | Set to `http://localhost:3000` for dev |
| **Redirect URLs** | Same page | Add `http://localhost:3000/**` |

---

## 2. Run the SQL Migrations

Open **SQL Editor** in the Supabase dashboard (left sidebar).  
Run each file **in order** — wait for the green checkmark before moving to the next.

| Order | File | What it does |
|---|---|---|
| 1st | `001_schema.sql` | Creates enums, tables, constraints |
| 2nd | `002_rls_policies.sql` | Enables RLS + creates all security policies |
| 3rd | `003_triggers_functions.sql` | Auto-profile creation, role-change prevention, timestamps |
| 4th | `004_views_indexes.sql` | Admin/club dashboard views + performance indexes |
| 5th | `005_seed_admin.sql` | Run selectively to bootstrap your admin account |

> [!CAUTION]
> Always run them in order. File 2 depends on 1, file 3 depends on 2, etc.

---

## 3. Create Your First User & Become Super Admin

1. Go to **Authentication** → **Users** → **Add User**
2. Enter your email + password → click **Create User**
3. Check the **Table Editor** → `profiles` — you should see your new row with `role = 'club_member'`
4. Open **SQL Editor** and run:

```sql
-- Replace the UUID with YOUR user id from Authentication → Users
UPDATE public.profiles
SET role = 'super_admin'
WHERE id = 'paste-your-uuid-here';
```

5. Verify: `SELECT * FROM public.profiles;` — your role should now be `super_admin`

---

## 4. Next.js Client Setup (for later)

When you're ready to build the frontend, here's how to connect:

### Install dependencies

```bash
npx -y create-next-app@latest ./  --typescript --eslint --app --src-dir --tailwind --import-alias "@/*"
npm install @supabase/supabase-js @supabase/ssr
```

### Environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Get the values from **Supabase Dashboard → Settings → API**:
- `NEXT_PUBLIC_SUPABASE_URL` → Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` → `anon` `public` key
- `SUPABASE_SERVICE_ROLE_KEY` → `service_role` key (⚠️ server-side only!)

### Supabase client files

Create two client files — one for browser, one for server:

**`src/lib/supabase/client.ts`** (browser):
```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

**`src/lib/supabase/server.ts`** (server components / route handlers):
```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component — can't set cookies, which is fine
          }
        },
      },
    }
  )
}
```

**`src/middleware.ts`** (refresh auth session on every request):
```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh the auth token
  await supabase.auth.getUser()

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

---

## 5. Testing the Backend

### Test 1: Trigger works (profile auto-created)

1. Create a new user in **Authentication → Users**
2. Open **Table Editor → profiles**
3. ✅ A row should exist with `role = 'club_member'`

### Test 2: RLS blocks unauthorized access

Open the **SQL Editor** and run:

```sql
-- This should return rows (you're running as postgres which bypasses RLS)
SELECT * FROM public.reservations;

-- To simulate a real user, go to the API Docs (left sidebar)
-- and try querying from the client library — RLS will be enforced there.
```

### Test 3: End-to-end flow

Run these in the SQL Editor (replace UUIDs with your real values):

```sql
-- 1. Create a club
INSERT INTO public.clubs (name, contact_email)
VALUES ('Cybersecurity Club', 'cyber@school.edu')
RETURNING id;

-- 2. Assign yourself to the club (use your user UUID + club UUID from above)
UPDATE public.profiles
SET club_id = '<CLUB-UUID>'
WHERE id = '<YOUR-USER-UUID>';

-- 3. Create a reservation
INSERT INTO public.reservations (
    club_id, requested_by, space_type,
    reservation_date, start_time, end_time, description
)
VALUES (
    '<CLUB-UUID>', '<YOUR-USER-UUID>', 'Amphitheatre A',
    CURRENT_DATE + INTERVAL '7 days', '14:00', '16:00',
    'Weekly meeting'
);

-- 4. Check the admin view
SELECT * FROM public.admin_reservations_view;

-- 5. Approve the reservation (as admin)
UPDATE public.reservations
SET status = 'approved',
    reviewed_by = '<YOUR-USER-UUID>',
    admin_notes = 'Approved — room confirmed'
WHERE status = 'pending';

-- 6. Verify
SELECT * FROM public.admin_reservations_view;
```

### Test 4: Verify RLS is enabled

```sql
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clubs', 'profiles', 'reservations');
-- All three should show rowsecurity = true
```

---

## 6. Architecture Overview

```
┌────────────────────────────────────────────────────────────┐
│                    Supabase Project                         │
│                                                            │
│  ┌──────────┐    ┌──────────────┐    ┌──────────────────┐ │
│  │ auth.users│───▶│   profiles   │───▶│   reservations   │ │
│  │ (built-in)│    │ (role, club) │    │ (space, status)  │ │
│  └──────────┘    └──────┬───────┘    └────────┬─────────┘ │
│       │                 │                     │            │
│       │         ┌───────▼───────┐             │            │
│       │         │     clubs     │◄────────────┘            │
│       │         │ (name, email) │                          │
│       │         └───────────────┘                          │
│       │                                                    │
│  ┌────▼──────────────────────────────────────────────────┐ │
│  │  RLS Policies (zero-trust, per-table, per-operation)  │ │
│  └───────────────────────────────────────────────────────┘ │
│                                                            │
│  ┌───────────────────────────────────────────────────────┐ │
│  │  Triggers: auto-profile, prevent-role-change,         │ │
│  │           auto-updated_at                              │ │
│  └───────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────┐     ┌────────────────┐
│  Next.js App Router │────▶│   Vercel       │
│  (@supabase/ssr)    │     │   (hosting)    │
└─────────────────────┘     └────────────────┘
```
