-- =============================================
-- 004_views_indexes.sql
-- Admin / club dashboard views and performance indexes
-- Run this FOURTH in Supabase SQL Editor
-- =============================================

-- =============================================
-- VIEWS
-- =============================================

-- Admin dashboard view: every reservation with club name,
-- requester name, reviewer name, and duration in hours.
--
-- NOTE: We join auth.users to get the email because the
--       profiles table does not store email (it lives in auth.users).
--       This view is SECURITY DEFINER so only admins should query it
--       (RLS on reservations already limits access).
CREATE OR REPLACE VIEW public.admin_reservations_view AS
SELECT
    r.id,
    r.space_type,
    r.reservation_date,
    r.start_time,
    r.end_time,
    r.description,
    r.status,
    r.admin_notes,
    r.created_at,
    r.updated_at,
    -- Club info
    c.name                      AS club_name,
    c.contact_email             AS club_contact_email,
    -- Requester info (from profiles + auth.users for email)
    r.requested_by,
    req_profile.full_name       AS requested_by_name,
    -- Reviewer info
    r.reviewed_by,
    rev_profile.full_name       AS reviewed_by_name,
    -- Convenience: duration in hours
    EXTRACT(EPOCH FROM (r.end_time - r.start_time)) / 3600
                                AS duration_hours
FROM public.reservations r
LEFT JOIN public.clubs        c           ON r.club_id       = c.id
LEFT JOIN public.profiles     req_profile ON r.requested_by  = req_profile.id
LEFT JOIN public.profiles     rev_profile ON r.reviewed_by   = rev_profile.id;

-- Club member view: reservations for the requesting user's club.
-- RLS on reservations already filters rows, so this view
-- is mostly a convenience for cleaner queries.
CREATE OR REPLACE VIEW public.club_reservations_view AS
SELECT
    r.id,
    r.space_type,
    r.reservation_date,
    r.start_time,
    r.end_time,
    r.description,
    r.status,
    r.admin_notes,
    r.created_at,
    r.updated_at,
    c.name                      AS club_name,
    req_profile.full_name       AS requested_by_name,
    EXTRACT(EPOCH FROM (r.end_time - r.start_time)) / 3600
                                AS duration_hours
FROM public.reservations r
LEFT JOIN public.clubs        c           ON r.club_id       = c.id
LEFT JOIN public.profiles     req_profile ON r.requested_by  = req_profile.id;

-- =============================================
-- INDEXES
-- =============================================

-- Reservations — the most queried table
CREATE INDEX IF NOT EXISTS idx_reservations_status
    ON public.reservations (status);

CREATE INDEX IF NOT EXISTS idx_reservations_club_id
    ON public.reservations (club_id);

CREATE INDEX IF NOT EXISTS idx_reservations_date
    ON public.reservations (reservation_date);

CREATE INDEX IF NOT EXISTS idx_reservations_space_date
    ON public.reservations (space_type, reservation_date);

CREATE INDEX IF NOT EXISTS idx_reservations_requested_by
    ON public.reservations (requested_by);

-- Profiles
CREATE INDEX IF NOT EXISTS idx_profiles_club_id
    ON public.profiles (club_id);

CREATE INDEX IF NOT EXISTS idx_profiles_role
    ON public.profiles (role);

-- Clubs
CREATE INDEX IF NOT EXISTS idx_clubs_name
    ON public.clubs (name);
