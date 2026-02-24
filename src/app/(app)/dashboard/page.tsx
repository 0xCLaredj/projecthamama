'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile, Reservation } from '@/lib/types'
import Link from 'next/link'

interface Stats {
    total: number
    pending: number
    approved: number
    completed: number
}

export default function DashboardPage() {
    const [profile, setProfile] = useState<Profile | null>(null)
    const [stats, setStats] = useState<Stats>({ total: 0, pending: 0, approved: 0, completed: 0 })
    const [upcoming, setUpcoming] = useState<Reservation[]>([])
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => {
        async function fetchData() {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { data: prof } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single()

            if (!prof) return
            setProfile(prof)

            const isAdmin = prof.role === 'admin' || prof.role === 'super_admin'

            let query = supabase.from('reservations').select('*')
            if (!isAdmin && prof.club_id) {
                query = query.eq('club_id', prof.club_id)
            }

            const { data } = await query.order('reservation_date', { ascending: true })
            const reservations = data || []

            setStats({
                total: reservations.length,
                pending: reservations.filter(r => r.status === 'pending').length,
                approved: reservations.filter(r => r.status === 'approved').length,
                completed: reservations.filter(r => r.status === 'completed').length,
            })

            const today = new Date().toISOString().split('T')[0]
            setUpcoming(
                reservations
                    .filter(r => r.status === 'approved' && r.reservation_date >= today)
                    .slice(0, 5)
            )
            setLoading(false)
        }

        fetchData()
    }, [])

    const isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin'

    const statCards = [
        { label: 'Total', value: stats.total, color: '#fca5a5', bg: 'rgba(220, 38, 38, 0.08)', icon: '📊' },
        { label: 'Pending', value: stats.pending, color: 'var(--status-pending)', bg: 'var(--status-pending-bg)', icon: '⏳' },
        { label: 'Approved', value: stats.approved, color: 'var(--status-approved)', bg: 'var(--status-approved-bg)', icon: '✅' },
        { label: 'Completed', value: stats.completed, color: 'var(--status-completed)', bg: 'var(--status-completed-bg)', icon: '🏁' },
    ]

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                    {isAdmin ? 'Admin Dashboard' : 'Dashboard'}
                </h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Welcome back, <span style={{ color: '#fca5a5' }}>{profile?.full_name || 'User'}</span>
                </p>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 stagger">
                {statCards.map((stat) => (
                    <div key={stat.label} className="stat-card animate-fade-in" style={{ opacity: 0 }}>
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                                {stat.label}
                            </span>
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
                                style={{ background: stat.bg }}>
                                {stat.icon}
                            </div>
                        </div>
                        <p className="text-3xl font-bold" style={{ color: stat.color }}>
                            {loading ? '—' : stat.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* Quick Actions + Upcoming */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Quick Actions */}
                <div className="glass-card p-6">
                    <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Quick Actions</h2>
                    <div className="space-y-3">
                        <Link href="/reservations/new" className="btn-primary w-full justify-center" style={{ display: 'flex' }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <line x1="12" y1="5" x2="12" y2="19" />
                                <line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                            New Reservation
                        </Link>
                        <Link href="/reservations" className="btn-secondary w-full justify-center" style={{ display: 'flex' }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                <line x1="16" y1="2" x2="16" y2="6" />
                                <line x1="8" y1="2" x2="8" y2="6" />
                                <line x1="3" y1="10" x2="21" y2="10" />
                            </svg>
                            View Reservations
                        </Link>
                        {isAdmin && (
                            <Link href="/admin/reservations" className="btn-secondary w-full justify-center" style={{ display: 'flex' }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                    <polyline points="14 2 14 8 20 8" />
                                </svg>
                                Review All Requests
                            </Link>
                        )}
                    </div>
                </div>

                {/* Upcoming Reservations */}
                <div className="glass-card p-6 lg:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Upcoming Reservations
                        </h2>
                        <Link href="/reservations" className="text-xs font-medium hover:underline" style={{ color: '#fca5a5' }}>
                            View all →
                        </Link>
                    </div>

                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map(i => <div key={i} className="skeleton h-16 w-full" />)}
                        </div>
                    ) : upcoming.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="text-3xl mb-3">📅</div>
                            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                                No upcoming reservations
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {upcoming.map((r) => (
                                <div key={r.id} className="flex items-center gap-4 p-4 rounded-xl transition-all hover:bg-white/[0.02]"
                                    style={{ border: '1px solid var(--border-subtle)' }}>
                                    <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                                        style={{ background: 'rgba(220, 38, 38, 0.08)' }}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fca5a5" strokeWidth="1.8" strokeLinecap="round">
                                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                            <line x1="16" y1="2" x2="16" y2="6" />
                                            <line x1="8" y1="2" x2="8" y2="6" />
                                            <line x1="3" y1="10" x2="21" y2="10" />
                                        </svg>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                                            {r.space_type}
                                        </p>
                                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                            {r.reservation_date} · {r.start_time?.slice(0, 5)} – {r.end_time?.slice(0, 5)}
                                        </p>
                                    </div>
                                    <span className="badge status-approved text-xs">Approved</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
