-- =============================================
-- 002_rls_policies.sql
-- Row Level Security with zero-trust approach
-- Run this SECOND in Supabase SQL Editor
-- =============================================

-- =============================================
-- ENABLE RLS ON ALL TABLES
-- =============================================

ALTER TABLE public.clubs        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- FORCE RLS even for the table owner (postgres role).
-- This is the "belt and suspenders" approach — without it,
-- the postgres role bypasses all policies.
ALTER TABLE public.clubs        FORCE ROW LEVEL SECURITY;
ALTER TABLE public.profiles     FORCE ROW LEVEL SECURITY;
ALTER TABLE public.reservations FORCE ROW LEVEL SECURITY;

-- =============================================
-- HELPER FUNCTIONS (used inside policies)
-- =============================================

-- Returns the current authenticated user's role.
-- SECURITY DEFINER so the function runs as postgres and can
-- read the profiles table regardless of RLS on profiles itself.
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS user_role
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT role FROM public.profiles WHERE id = (SELECT auth.uid());
$$;

-- Returns the current authenticated user's club_id.
CREATE OR REPLACE FUNCTION public.get_current_user_club_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT club_id FROM public.profiles WHERE id = (SELECT auth.uid());
$$;

-- Returns TRUE if the current user is admin or super_admin.
CREATE OR REPLACE FUNCTION public.is_admin_or_super()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = (SELECT auth.uid())
          AND role IN ('admin', 'super_admin')
    );
$$;

-- =============================================
-- CLUBS — RLS POLICIES
-- =============================================

-- 1. Club members can read ONLY their own club
CREATE POLICY "clubs_select_own"
    ON public.clubs FOR SELECT
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND id = public.get_current_user_club_id()
    );

-- 2. Admins / super admins can read ALL clubs
CREATE POLICY "clubs_select_all_admin"
    ON public.clubs FOR SELECT
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND public.is_admin_or_super()
    );

-- 3. Any authenticated user may register a new club
CREATE POLICY "clubs_insert"
    ON public.clubs FOR INSERT
    WITH CHECK (
        (SELECT auth.role()) = 'authenticated'
    );

-- 4. Only super admins can update clubs
CREATE POLICY "clubs_update_super"
    ON public.clubs FOR UPDATE
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND public.get_current_user_role() = 'super_admin'
    );

-- 5. Only super admins can delete clubs
CREATE POLICY "clubs_delete_super"
    ON public.clubs FOR DELETE
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND public.get_current_user_role() = 'super_admin'
    );

-- =============================================
-- PROFILES — RLS POLICIES
-- =============================================

-- 1. Users can always read their own profile
CREATE POLICY "profiles_select_own"
    ON public.profiles FOR SELECT
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND id = (SELECT auth.uid())
    );

-- 2. Club members can see fellow members of the same club
CREATE POLICY "profiles_select_club_mates"
    ON public.profiles FOR SELECT
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND club_id IS NOT NULL
        AND club_id = public.get_current_user_club_id()
    );

-- 3. Admins / super admins can see all profiles
CREATE POLICY "profiles_select_all_admin"
    ON public.profiles FOR SELECT
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND public.is_admin_or_super()
    );

-- 4. Users can UPDATE their own profile
--    BUT they CANNOT change their own role (enforced by trigger, see 003).
CREATE POLICY "profiles_update_own"
    ON public.profiles FOR UPDATE
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND id = (SELECT auth.uid())
    );

-- 5. Super admins can update ANY profile (including role changes)
CREATE POLICY "profiles_update_super"
    ON public.profiles FOR UPDATE
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND public.get_current_user_role() = 'super_admin'
    );

-- =============================================
-- RESERVATIONS — RLS POLICIES
-- =============================================

-- 1. Club members can read their own club's reservations
CREATE POLICY "reservations_select_own_club"
    ON public.reservations FOR SELECT
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND club_id = public.get_current_user_club_id()
    );

-- 2. Admins / super admins can read ALL reservations
CREATE POLICY "reservations_select_all_admin"
    ON public.reservations FOR SELECT
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND public.is_admin_or_super()
    );

-- 3. Club members can INSERT reservations for their OWN club only,
--    and must set requested_by to their own user id.
CREATE POLICY "reservations_insert_member"
    ON public.reservations FOR INSERT
    WITH CHECK (
        (SELECT auth.role()) = 'authenticated'
        AND club_id  = public.get_current_user_club_id()
        AND requested_by = (SELECT auth.uid())
    );

-- 4. Club members can UPDATE their own PENDING reservations
--    (e.g. fix a typo). They cannot change the status to approved/declined.
CREATE POLICY "reservations_update_own_pending"
    ON public.reservations FOR UPDATE
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND requested_by = (SELECT auth.uid())
        AND status = 'pending'
    )
    WITH CHECK (
        -- Members may only keep status as 'pending' (no self-approvals)
        status = 'pending'
    );

-- 5. Admins / super admins can UPDATE any reservation
--    (approve, decline, mark completed, add notes)
CREATE POLICY "reservations_update_admin"
    ON public.reservations FOR UPDATE
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND public.is_admin_or_super()
    );

-- 6. Club members can DELETE their own PENDING reservations
CREATE POLICY "reservations_delete_own_pending"
    ON public.reservations FOR DELETE
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND requested_by = (SELECT auth.uid())
        AND status = 'pending'
    );
