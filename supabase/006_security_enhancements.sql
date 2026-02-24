-- =============================================
-- 006_security_enhancements.sql
-- Audit Logs, Double-Booking Prevention, Rate Limiting
-- Run this SIXTH in Supabase SQL Editor (after 005)
-- =============================================


-- #############################################
-- SECTION 1: AUDIT LOGS
-- Records every reservation status change with
-- who did it, old status, new status, and when.
-- #############################################

-- ----- TABLE -----

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id              UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    reservation_id  UUID                NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
    actor_id        UUID                REFERENCES public.profiles(id) ON DELETE SET NULL,
    old_status      reservation_status  NOT NULL,
    new_status      reservation_status  NOT NULL,
    changed_at      TIMESTAMPTZ         NOT NULL DEFAULT now()
);

COMMENT ON TABLE  public.audit_logs                IS 'Immutable log of every reservation status change';
COMMENT ON COLUMN public.audit_logs.actor_id       IS 'The admin/super_admin who changed the status (NULL if user was deleted)';
COMMENT ON COLUMN public.audit_logs.old_status     IS 'Status before the change';
COMMENT ON COLUMN public.audit_logs.new_status     IS 'Status after the change';

-- ----- INDEXES -----

CREATE INDEX IF NOT EXISTS idx_audit_logs_reservation_id
    ON public.audit_logs (reservation_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id
    ON public.audit_logs (actor_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_changed_at
    ON public.audit_logs (changed_at DESC);

-- ----- RLS -----
-- Only admins/super_admins can read audit logs.
-- No INSERT/UPDATE/DELETE policies — all writes happen
-- through the trigger function (SECURITY DEFINER).

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;

CREATE POLICY "audit_logs_select_admin"
    ON public.audit_logs FOR SELECT
    USING (
        (SELECT auth.role()) = 'authenticated'
        AND public.is_admin_or_super()   -- helper from 002_rls_policies.sql
    );

-- ----- TRIGGER FUNCTION -----
-- Fires AFTER UPDATE on reservations.
-- Only runs when the status column actually changed.

CREATE OR REPLACE FUNCTION public.log_reservation_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER                -- bypasses RLS to write into audit_logs
SET search_path = public        -- prevent search_path hijacking
AS $$
BEGIN
    -- Only log when status actually changed
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO public.audit_logs (reservation_id, actor_id, old_status, new_status)
        VALUES (
            NEW.id,
            (SELECT auth.uid()),   -- the admin performing the update
            OLD.status,
            NEW.status
        );
    END IF;

    RETURN NEW;
END;
$$;

-- ----- TRIGGER -----

DROP TRIGGER IF EXISTS trg_log_status_change ON public.reservations;
CREATE TRIGGER trg_log_status_change
    AFTER UPDATE ON public.reservations
    FOR EACH ROW
    EXECUTE FUNCTION public.log_reservation_status_change();


-- #############################################
-- SECTION 2: DOUBLE-BOOKING PREVENTION
-- Blocks INSERT or UPDATE if another APPROVED
-- reservation already occupies the same space
-- and overlapping time on the same date.
-- #############################################

CREATE OR REPLACE FUNCTION public.check_double_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.reservations
        WHERE space_type        = NEW.space_type
          AND reservation_date  = NEW.reservation_date
          AND status            = 'approved'            -- only block against approved bookings
          AND id               != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
          -- PostgreSQL OVERLAPS: (s1, e1) OVERLAPS (s2, e2)
          -- Returns TRUE when the two time ranges share any point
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


-- #############################################
-- SECTION 3: DATABASE-LEVEL RATE LIMITING
-- Prevents a user from creating more than one
-- reservation request within a 60-second window.
-- Only applies to INSERT (not UPDATE).
-- #############################################

CREATE OR REPLACE FUNCTION public.enforce_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.reservations
        WHERE requested_by = NEW.requested_by
          AND created_at   > now() - interval '60 seconds'
    ) THEN
        RAISE EXCEPTION 'Rate limit exceeded: you can only create one reservation per 60 seconds';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_rate_limit ON public.reservations;
CREATE TRIGGER trg_enforce_rate_limit
    BEFORE INSERT ON public.reservations
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_rate_limit();


-- #############################################
-- VERIFICATION QUERIES
-- Run these AFTER the migration to test each feature.
-- Replace UUIDs with real values from your database.
-- #############################################

/*
-- =============================================
-- TEST 1: Audit Log Trigger
-- =============================================

-- 1a. Find an existing pending reservation (or create one)
SELECT id, status FROM public.reservations WHERE status = 'pending' LIMIT 1;

-- 1b. Change its status (replace <RESERVATION-UUID> with the id from above)
UPDATE public.reservations
SET status      = 'approved',
    reviewed_by = (SELECT id FROM public.profiles WHERE role IN ('admin', 'super_admin') LIMIT 1),
    admin_notes = 'Test: verifying audit log trigger'
WHERE id = '<RESERVATION-UUID>';

-- 1c. Check the audit log — you should see one new row
SELECT * FROM public.audit_logs ORDER BY changed_at DESC LIMIT 5;

-- Expected: reservation_id = <RESERVATION-UUID>, old_status = 'pending', new_status = 'approved'


-- =============================================
-- TEST 2: Double-Booking Prevention
-- =============================================

-- 2a. Create and approve a reservation (replace <CLUB-UUID> and <USER-UUID>)
INSERT INTO public.reservations (club_id, requested_by, space_type, reservation_date, start_time, end_time, status)
VALUES ('<CLUB-UUID>', '<USER-UUID>', 'Amphitheatre A', CURRENT_DATE + 30, '14:00', '16:00', 'approved');

-- 2b. Try to insert an overlapping reservation for the same space
--     This SHOULD FAIL with: "This space is already booked for the selected time slot"
INSERT INTO public.reservations (club_id, requested_by, space_type, reservation_date, start_time, end_time)
VALUES ('<CLUB-UUID>', '<USER-UUID>', 'Amphitheatre A', CURRENT_DATE + 30, '15:00', '17:00');

-- 2c. A non-overlapping reservation SHOULD SUCCEED
INSERT INTO public.reservations (club_id, requested_by, space_type, reservation_date, start_time, end_time)
VALUES ('<CLUB-UUID>', '<USER-UUID>', 'Amphitheatre A', CURRENT_DATE + 30, '16:00', '18:00');

-- 2d. A different space on the same date and time SHOULD SUCCEED
INSERT INTO public.reservations (club_id, requested_by, space_type, reservation_date, start_time, end_time)
VALUES ('<CLUB-UUID>', '<USER-UUID>', 'Room 101', CURRENT_DATE + 30, '14:00', '16:00');


-- =============================================
-- TEST 3: Rate Limiting
-- =============================================

-- 3a. Insert a reservation (replace UUIDs)
INSERT INTO public.reservations (club_id, requested_by, space_type, reservation_date, start_time, end_time)
VALUES ('<CLUB-UUID>', '<USER-UUID>', 'Room 202', CURRENT_DATE + 31, '09:00', '10:00');

-- 3b. Immediately insert another — this SHOULD FAIL with:
--     "Rate limit exceeded: you can only create one reservation per 60 seconds"
INSERT INTO public.reservations (club_id, requested_by, space_type, reservation_date, start_time, end_time)
VALUES ('<CLUB-UUID>', '<USER-UUID>', 'Room 203', CURRENT_DATE + 32, '09:00', '10:00');

-- 3c. Wait 60 seconds, then try again — it SHOULD SUCCEED
-- (use pg_sleep for testing, but this blocks the SQL Editor)
-- SELECT pg_sleep(61);
-- INSERT INTO public.reservations (...)


-- =============================================
-- VERIFY: All triggers are installed
-- =============================================
SELECT tgname, tgrelid::regclass, tgenabled
FROM pg_trigger
WHERE tgname IN (
    'trg_log_status_change',
    'trg_prevent_double_booking',
    'trg_enforce_rate_limit'
);
-- Expected: 3 rows, all enabled ('O' = origin, meaning enabled)


-- =============================================
-- VERIFY: RLS is enabled on audit_logs
-- =============================================
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'audit_logs';
-- Expected: rowsecurity = true

*/
