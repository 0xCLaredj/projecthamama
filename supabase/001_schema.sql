-- =============================================
-- 001_schema.sql
-- Complete database schema for Classroom Reservation System
-- Run this FIRST in Supabase SQL Editor
-- =============================================

-- Enable UUID extension (Supabase usually has this, but just in case)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- ENUMS
-- =============================================

-- User roles: club_member (default), admin (Diversity Dept), super_admin (you)
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('club_member', 'admin', 'super_admin');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Reservation lifecycle: pending -> approved/declined, approved -> completed
DO $$ BEGIN
    CREATE TYPE reservation_status AS ENUM ('pending', 'approved', 'declined', 'completed');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- =============================================
-- TABLES
-- =============================================

-- Student clubs and organizations
CREATE TABLE IF NOT EXISTS public.clubs (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        TEXT        UNIQUE NOT NULL,
    contact_email TEXT,
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

-- User profiles — one row per auth.users row (created automatically by trigger)
-- club_id is NULL for admins who don't belong to a specific club
CREATE TABLE IF NOT EXISTS public.profiles (
    id          UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name   TEXT,
    role        user_role   NOT NULL DEFAULT 'club_member',
    club_id     UUID        REFERENCES public.clubs(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Room / amphitheatre reservation requests
CREATE TABLE IF NOT EXISTS public.reservations (
    id                UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    club_id           UUID                NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
    requested_by      UUID                NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    space_type        VARCHAR(100)        NOT NULL,       -- e.g. "Amphitheatre A", "Room 101"
    reservation_date  DATE                NOT NULL,
    start_time        TIME                NOT NULL,
    end_time          TIME                NOT NULL,
    description       TEXT,
    status            reservation_status  NOT NULL DEFAULT 'pending',
    admin_notes       TEXT,
    reviewed_by       UUID                REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ         DEFAULT now(),
    updated_at        TIMESTAMPTZ         DEFAULT now(),

    -- Business‑rule constraints
    CONSTRAINT chk_start_before_end CHECK (start_time < end_time)
);

-- =============================================
-- TABLE COMMENTS
-- =============================================

COMMENT ON TABLE  public.clubs        IS 'Student clubs and organizations';
COMMENT ON TABLE  public.profiles     IS 'User profiles extending Supabase auth.users';
COMMENT ON TABLE  public.reservations IS 'Room / amphitheatre reservation requests';

COMMENT ON COLUMN public.reservations.space_type      IS 'Free-text name of the room or amphitheatre';
COMMENT ON COLUMN public.reservations.status          IS 'pending → approved/declined; approved → completed';
COMMENT ON COLUMN public.reservations.reviewed_by     IS 'Admin who approved / declined the request';
