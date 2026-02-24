'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Reservation } from '@/lib/types'
import Link from 'next/link'

type StatusFilter = 'all' | 'pending' | 'approved' | 'declined' | 'completed'

export default function ReservationsPage() {
    const [reservations, setReservations] = useState<Reservation[]>([])
    const [filter, setFilter] = useState<StatusFilter>('all')
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => { fetchReservations() }, [])

    async function fetchReservations() {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data: profile } = await supabase
            .from('profiles').select('club_id').eq('id', user.id).single()

        let query = supabase.from('reservations').select('*')
        if (profile?.club_id) {
            query = query.eq('club_id', profile.club_id)
        }

        const { data } = await query.order('created_at', { ascending: false })
        setReservations(data || [])
        setLoading(false)
    }

    async function handleCancel(id: string) {
        const { error } = await supabase
            .from('reservations')
            .update({ status: 'declined' })
            .eq('id', id)
            .eq('status', 'pending')

        if (!error) fetchReservations()
    }

    const filtered = filter === 'all' ? reservations : reservations.filter(r => r.status === filter)
    const filters: StatusFilter[] = ['all', 'pending', 'approved', 'declined', 'completed']

    return (
        <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                        Reservations
                    </h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                        Your club&apos;s booking history
                    </p>
                </div>
                <Link href="/reservations/new" className="btn-primary">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    New Booking
                </Link>
            </div>

            {/* Filter pills */}
            <div className="flex gap-2 mb-6 flex-wrap">
                {filters.map(f => (
                    <button key={f}
                        className={`filter-pill ${filter === f ? 'active' : ''}`}
                        onClick={() => setFilter(f)}>
                        {f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                ))}
            </div>

            {/* Reservation list */}
            <div className="glass-card overflow-hidden">
                {loading ? (
                    <div className="p-6 space-y-4">
                        {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-14 w-full" />)}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-16">
                        <div className="text-3xl mb-3">📋</div>
                        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No reservations found</p>
                    </div>
                ) : (
                    <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                        {filtered.map(r => (
                            <div key={r.id} className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-white/[0.01]">
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                                    style={{ background: 'rgba(220, 38, 38, 0.06)' }}>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fca5a5" strokeWidth="1.8" strokeLinecap="round">
                                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                        <line x1="16" y1="2" x2="16" y2="6" />
                                        <line x1="8" y1="2" x2="8" y2="6" />
                                        <line x1="3" y1="10" x2="21" y2="10" />
                                    </svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                                        {r.space_type}
                                    </p>
                                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                        {r.reservation_date} · {r.start_time?.slice(0, 5)} – {r.end_time?.slice(0, 5)}
                                        {r.description && ` · ${r.description}`}
                                    </p>
                                </div>
                                <span className={`badge status-${r.status}`}>
                                    {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                                </span>
                                {r.status === 'pending' && (
                                    <button onClick={() => handleCancel(r.id)} className="btn-danger text-xs"
                                        style={{ padding: '0.375rem 0.75rem' }}>
                                        Cancel
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
