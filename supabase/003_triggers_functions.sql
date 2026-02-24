-- =============================================
-- 003_triggers_functions.sql
-- Triggers and server-side helper functions
-- Run this THIRD in Supabase SQL Editor
-- =============================================

-- =============================================
-- TRIGGER: Auto-create a profile when a new user signs up
-- =============================================

-- This function fires AFTER a row is inserted into auth.users.
-- It copies the user's id and full_name (from sign-up metadata) into
-- the public.profiles table with the default role 'club_member'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER          -- runs as postgres so it can write to profiles
SET search_path = public  -- prevent search_path hijacking
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, role)
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data ->> 'full_name',   -- set during sign-up
            NEW.email                                   -- fallback
        ),
        'club_member'
    );
    RETURN NEW;
END;
$$;

-- Wire the trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- TRIGGER: Prevent non-super-admins from changing their own role
-- =============================================
-- This is the fix for the "OLD.role" bug in the original RLS.
-- RLS WITH CHECK clauses do NOT have access to the OLD row,
-- so we enforce this rule in a BEFORE UPDATE trigger instead.

CREATE OR REPLACE FUNCTION public.prevent_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    caller_role user_role;
BEGIN
    -- Get the role of the user making the request
    SELECT role INTO caller_role
    FROM public.profiles
    WHERE id = (SELECT auth.uid());

    -- If the caller is NOT a super_admin and they are trying
    -- to change the role field, block it.
    IF caller_role IS DISTINCT FROM 'super_admin'
       AND NEW.role IS DISTINCT FROM OLD.role
    THEN
        RAISE EXCEPTION 'Only super admins can change user roles';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_role_change_trigger ON public.profiles;
CREATE TRIGGER prevent_role_change_trigger
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_role_change();

-- =============================================
-- TRIGGER: Auto-update the updated_at column
-- =============================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Apply to all three tables
DROP TRIGGER IF EXISTS trg_clubs_updated_at ON public.clubs;
CREATE TRIGGER trg_clubs_updated_at
    BEFORE UPDATE ON public.clubs
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_reservations_updated_at ON public.reservations;
CREATE TRIGGER trg_reservations_updated_at
    BEFORE UPDATE ON public.reservations
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- OPTIONAL: Double-booking prevention
-- Uncomment the block below if you want to prevent
-- two approved/pending reservations from overlapping
-- on the same space and date.
-- =============================================

/*
CREATE OR REPLACE FUNCTION public.check_double_booking()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.reservations
        WHERE space_type        = NEW.space_type
          AND reservation_date  = NEW.reservation_date
          AND status            IN ('pending', 'approved')
          AND id               != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
          AND (NEW.start_time, NEW.end_time) OVERLAPS (start_time, end_time)
    ) THEN
        RAISE EXCEPTION 'This space is already booked for the selected time slot';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_double_booking ON public.reservations;
CREATE TRIGGER trg_prevent_double_booking
    BEFORE INSERT OR UPDATE ON public.reservations
    FOR EACH ROW
    EXECUTE FUNCTION public.check_double_booking();
*/
