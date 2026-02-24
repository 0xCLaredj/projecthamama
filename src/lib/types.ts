// =============================================
// Database type definitions
// Mirrors the Supabase schema exactly
// =============================================

export type UserRole = 'club_member' | 'admin' | 'super_admin'
export type ReservationStatus = 'pending' | 'approved' | 'declined' | 'completed'

export interface Club {
  id: string
  name: string
  contact_email: string | null
  created_at: string
  updated_at: string
}

export interface Profile {
  id: string
  full_name: string | null
  role: UserRole
  club_id: string | null
  created_at: string
  updated_at: string
}

export interface Reservation {
  id: string
  club_id: string
  requested_by: string
  space_type: string
  reservation_date: string
  start_time: string
  end_time: string
  description: string | null
  status: ReservationStatus
  admin_notes: string | null
  reviewed_by: string | null
  created_at: string
  updated_at: string
}

// Joined view used by admin dashboard
export interface ReservationWithDetails extends Reservation {
  club_name: string
  requester_name: string | null
  reviewer_name: string | null
}

// Auth user from Supabase
export interface AuthUser {
  id: string
  email: string
}
