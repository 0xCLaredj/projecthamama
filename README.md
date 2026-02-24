<p align="center">
  <h1 align="center">🏫 Classroom Reservation System</h1>
  <p align="center">
    A modern, role-based room & amphitheatre reservation platform built for university clubs and departments.
    <br />
    <strong>Next.js 15 · Supabase · Tailwind CSS v4 · TypeScript</strong>
  </p>
</p>

---

## 📋 Overview

This application allows **student clubs** to request reservations for classrooms and amphitheatres, which are then **reviewed and managed by administrators** (e.g. the Diversity Department). It features a full role-based access control system, a sleek dark-themed UI, and a secure PostgreSQL backend powered by Supabase.

### Key Features

- 🔐 **Authentication** — Email/password login & signup via Supabase Auth
- 👥 **Role-Based Access Control** — Three roles: `super_admin`, `admin`, `club_member`
- 📅 **Reservation Management** — Create, view, approve, decline, and complete reservations
- 🏢 **Club Management** — Admin panel to create and manage student clubs
- 👤 **User Management** — Admins can view and manage user profiles and role assignments
- 📊 **Dashboard** — Role-aware dashboard showing relevant reservation data
- 🛡️ **Row Level Security** — Zero-trust database security via Supabase RLS policies
- 🎨 **Modern UI** — Dark-themed, responsive design with sidebar navigation

---

## 🏗️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Framework** | [Next.js 15](https://nextjs.org/) (App Router) | Full-stack React framework with server components |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | Type-safe development |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) | Utility-first CSS with CSS variables |
| **Database** | [Supabase](https://supabase.com/) (PostgreSQL) | Auth, database, RLS, real-time |
| **Auth** | [@supabase/ssr](https://github.com/supabase/auth-helpers) | Server-side auth with cookie management |
| **Build** | [Turbopack](https://turbo.build/pack) | Next.js dev server bundler |

---

## 📁 Project Structure

```
├── src/
│   ├── app/
│   │   ├── (app)/                    # Authenticated app routes (protected by layout)
│   │   │   ├── layout.tsx            # Auth guard + sidebar layout
│   │   │   ├── dashboard/            # Main dashboard page
│   │   │   ├── reservations/         # User reservation management
│   │   │   │   └── new/              # Create new reservation
│   │   │   ├── profile/              # User profile page
│   │   │   └── admin/                # Admin-only routes
│   │   │       ├── clubs/            # Club management (CRUD)
│   │   │       ├── users/            # User management
│   │   │       └── reservations/     # Reservation review (approve/decline)
│   │   ├── login/                    # Login page
│   │   ├── signup/                   # Signup page
│   │   ├── globals.css               # Global styles & CSS variables
│   │   ├── layout.tsx                # Root layout
│   │   └── page.tsx                  # Landing redirect
│   ├── components/
│   │   └── Sidebar.tsx               # Navigation sidebar (role-aware)
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts             # Browser Supabase client
│   │   │   └── server.ts             # Server-side Supabase client (cookies)
│   │   └── types.ts                  # TypeScript type definitions
│   └── middleware.ts                 # Auth middleware (session refresh + route protection)
├── supabase/                         # SQL migration files (run in order)
│   ├── 001_schema.sql                # Enums, tables, constraints
│   ├── 002_rls_policies.sql          # Row Level Security policies
│   ├── 003_triggers_functions.sql    # Auto-profile creation, timestamps
│   ├── 004_views_indexes.sql         # Admin views + performance indexes
│   ├── 005_seed_admin.sql            # Bootstrap admin account
│   └── 006_security_enhancements.sql # Additional security hardening
├── .env.example                      # Environment variable template
├── SETUP_GUIDE.md                    # Detailed setup instructions
└── package.json
```

---

## 🔄 Application Workflow

### User Flow
```
Sign Up → Profile Auto-Created (club_member) → Login → Dashboard
    │
    ├── View Reservations (own club's reservations)
    ├── Create New Reservation (select space, date, time)
    └── View/Edit Profile
```

### Admin Flow
```
Login (admin/super_admin) → Dashboard (all reservations overview)
    │
    ├── Manage Reservations → Review → Approve / Decline
    ├── Manage Clubs → Create / Edit / Delete clubs
    └── Manage Users → View profiles, assign roles & clubs
```

### Reservation Lifecycle
```
┌──────────┐     ┌──────────┐     ┌───────────┐
│ PENDING  │────▶│ APPROVED │────▶│ COMPLETED │
│          │     │          │     │           │
└──────────┘     └──────────┘     └───────────┘
      │
      ▼
┌──────────┐
│ DECLINED │
└──────────┘
```

---

## 🗃️ Database Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  Supabase (PostgreSQL)                    │
│                                                          │
│  ┌──────────┐    ┌──────────────┐    ┌────────────────┐ │
│  │auth.users│───▶│   profiles   │───▶│  reservations  │ │
│  │(built-in)│    │ (role, club) │    │(space, status) │ │
│  └──────────┘    └──────┬───────┘    └───────┬────────┘ │
│                         │                    │           │
│                  ┌──────▼──────┐             │           │
│                  │    clubs    │◄────────────┘           │
│                  │(name,email) │                         │
│                  └─────────────┘                         │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  RLS Policies (per-table, per-operation)           │  │
│  ├────────────────────────────────────────────────────┤  │
│  │  Triggers: auto-profile, prevent-role-change,      │  │
│  │            auto-updated_at timestamps              │  │
│  ├────────────────────────────────────────────────────┤  │
│  │  Views: admin_reservations_view,                   │  │
│  │         club_reservations_view                     │  │
│  └────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Tables

| Table | Description |
|---|---|
| `clubs` | Student clubs/organizations (name, contact email) |
| `profiles` | User profiles extending `auth.users` (role, club assignment) |
| `reservations` | Room/amphitheatre booking requests (space, date, time, status) |

### Roles

| Role | Permissions |
|---|---|
| `club_member` | View own club's reservations, create new reservations, edit profile |
| `admin` | All member permissions + approve/decline reservations, manage clubs |
| `super_admin` | All admin permissions + manage users, assign roles |

---

## 🔒 Security

- **Row Level Security (RLS)** — Every table has RLS enabled with granular policies per operation (SELECT, INSERT, UPDATE, DELETE)
- **Middleware Auth** — Every request passes through Next.js middleware to refresh auth tokens and protect routes
- **Server-Side Auth** — Supabase client uses `@supabase/ssr` with secure cookie handling
- **Role-Based Route Protection** — Admin routes are guarded at the layout level
- **Database Triggers** — Prevent unauthorized role escalation, auto-create profiles on signup
- **Constraint Validation** — Business rules enforced at the database level (e.g., `start_time < end_time`)

---

## 🚀 Getting Started

### Prerequisites

- [Node.js 18+](https://nodejs.org/)
- [Supabase account](https://supabase.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/0xCLaredj/projecthamama.git
cd projecthamama
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

1. Create a new project at [supabase.com/dashboard](https://supabase.com/dashboard)
2. Run the SQL migrations **in order** in the Supabase SQL Editor:
   - `supabase/001_schema.sql` → Tables & enums
   - `supabase/002_rls_policies.sql` → Security policies
   - `supabase/003_triggers_functions.sql` → Triggers & functions
   - `supabase/004_views_indexes.sql` → Views & indexes
   - `supabase/005_seed_admin.sql` → Admin bootstrap
   - `supabase/006_security_enhancements.sql` → Security hardening

> ⚠️ **Run them in order** — each file depends on the previous ones.

### 4. Configure Environment Variables

```bash
cp .env.example .env.local
```

Fill in the values from **Supabase Dashboard → Settings → API**:

| Variable | Where to Find |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` / `public` key |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key (⚠️ server-side only) |

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Create Your First Admin

1. Sign up through the app
2. In Supabase SQL Editor, promote yourself:

```sql
UPDATE public.profiles
SET role = 'super_admin'
WHERE id = 'your-user-uuid-here';
```

> 📖 For more detailed instructions, see [SETUP_GUIDE.md](./SETUP_GUIDE.md)

---

## 📜 SQL Migrations Reference

| File | Purpose |
|---|---|
| `001_schema.sql` | Creates `user_role` and `reservation_status` enums, `clubs`, `profiles`, and `reservations` tables with constraints |
| `002_rls_policies.sql` | Enables RLS on all tables with per-role SELECT/INSERT/UPDATE/DELETE policies |
| `003_triggers_functions.sql` | Auto-creates profile on signup, prevents unauthorized role changes, auto-updates `updated_at` timestamps |
| `004_views_indexes.sql` | Creates `admin_reservations_view` and `club_reservations_view` with JOINs; adds performance indexes |
| `005_seed_admin.sql` | Helper scripts to bootstrap the initial super_admin account |
| `006_security_enhancements.sql` | Additional security hardening — tighter RLS policies, input validation, audit improvements |

---

## 🛠️ Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with Turbopack |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
