-- =============================================
-- 005_seed_admin.sql
-- Bootstrap your super admin, test club, and test data
-- Run this AFTER at least one user has signed up
-- =============================================

-- =============================================
-- STEP 1: See who has signed up
-- =============================================

SELECT u.id, u.email, p.role, p.full_name, c.name AS club_name
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
LEFT JOIN public.clubs    c ON p.club_id = c.id
ORDER BY u.created_at;

-- =============================================
-- STEP 2: Promote YOURSELF to super_admin
-- =============================================
-- Copy your UUID from the query above, then uncomment and run:

-- UPDATE public.profiles
-- SET role = 'super_admin'
-- WHERE id = '<YOUR-USER-UUID-HERE>';

-- =============================================
-- STEP 3: (Optional) Create an admin user
-- =============================================
-- If someone from the Diversity Department has also signed up,
-- promote them to admin:

-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE id = '<ADMIN-USER-UUID-HERE>';

-- =============================================
-- STEP 4: Create a test club
-- =============================================

-- INSERT INTO public.clubs (name, contact_email)
-- VALUES ('Engineering Student Association', 'esa@school.edu')
-- RETURNING id;

-- =============================================
-- STEP 5: Assign users to the club
-- =============================================
-- Use the club UUID returned by Step 4:

-- UPDATE public.profiles
-- SET club_id = '<CLUB-UUID-HERE>'
-- WHERE id IN ('<USER-UUID-1>', '<USER-UUID-2>');

-- =============================================
-- STEP 6: Insert a test reservation
-- =============================================

-- INSERT INTO public.reservations (
--     club_id,
--     requested_by,
--     space_type,
--     reservation_date,
--     start_time,
--     end_time,
--     description
-- )
-- VALUES (
--     '<CLUB-UUID-HERE>',
--     '<USER-UUID-HERE>',
--     'Amphitheatre A',
--     CURRENT_DATE + INTERVAL '7 days',
--     '14:00',
--     '16:00',
--     'Weekly club meeting'
-- );

-- =============================================
-- VERIFICATION: Check everything
-- =============================================

-- 1. All users with roles and clubs
SELECT u.email, p.role, p.full_name, c.name AS club_name
FROM public.profiles p
JOIN auth.users u ON p.id = u.id
LEFT JOIN public.clubs c ON p.club_id = c.id
ORDER BY p.role, u.email;

-- 2. All reservations (admin view)
SELECT * FROM public.admin_reservations_view;

-- 3. Check RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clubs', 'profiles', 'reservations');
