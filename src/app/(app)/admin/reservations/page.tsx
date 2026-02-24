'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Reservation } from '@/lib/types'

type StatusFilter = 'all' | 'pending' | 'approved' | 'declined' | 'completed'

export default function AdminReservationsPage() {
    const [reservations, setReservations] = useState<Reservation[]>([])
    const [filter, setFilter] = useState<StatusFilter>('all')
    const [actionNotes, setActionNotes] = useState<Record<string, string>>({})
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => { fetchReservations() }, [])

    async function fetchReservations() {
        const { data } = await supabase
            .from('reservations')
            .select('*, clubs(name), profiles!reservations_requested_by_fkey(full_name)')
            .order('created_at', { ascending: false })

        setReservations(data || [])
        setLoading(false)
    }

    async function handleAction(id: string, status: 'approved' | 'declined' | 'completed') {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { error } = await supabase
            .from('reservations')
            .update({
                status,
                reviewed_by: user.id,
                admin_notes: actionNotes[id] || null,
            })
            .eq('id', id)

        if (!error) {
            fetchReservations()
            setActionNotes(prev => { const n = { ...prev }; delete n[id]; return n })
        }
    }

    const filtered = filter === 'all' ? reservations : reservations.filter(r => r.status === filter)
    const filters: StatusFilter[] = ['all', 'pending', 'approved', 'declined', 'completed']

    const pendingCount = reservations.filter(r => r.status === 'pending').length

    return (
        <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                        All Reservations
                    </h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                        Review and manage booking requests
                        {pendingCount > 0 && (
                            <span className="ml-2 badge badge-red">{pendingCount} pending</span>
                        )}
                    </p>
                </div>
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

            {/* Reservation Cards */}
            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-32 w-full" />)}
                </div>
            ) : filtered.length === 0 ? (
                <div className="glass-card text-center py-16">
                    <div className="text-3xl mb-3">📋</div>
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No reservations found</p>
                </div>
            ) : (
                <div className="space-y-3 stagger">
                    {filtered.map(r => {
                        const clubName = (r as any).clubs?.name || '—'
                        const requesterName = (r as any).profiles?.full_name || '—'

                        return (
                            <div key={r.id} className="glass-card p-5 animate-fade-in" style={{ opacity: 0 }}>
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-3 mb-2">
                                            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                                                {r.space_type}
                                            </p>
                                            <span className={`badge status-${r.status}`}>
                                                {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                                            <span>📅 {r.reservation_date}</span>
                                            <span>⏰ {r.start_time?.slice(0, 5)} – {r.end_time?.slice(0, 5)}</span>
                                            <span>🏢 {clubName}</span>
                                            <span>👤 {requesterName}</span>
                                        </div>
                                        {r.description && (
                                            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                                                {r.description}
                                            </p>
                                        )}
                                        {r.admin_notes && (
                                            <p className="text-xs mt-1 italic" style={{ color: 'var(--status-pending)' }}>
                                                Note: {r.admin_notes}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Actions for pending */}
                                {r.status === 'pending' && (
                                    <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                                        <input
                                            className="form-input mb-3 text-xs"
                                            placeholder="Add a note (optional)..."
                                            value={actionNotes[r.id] || ''}
                                            onChange={e => setActionNotes(prev => ({ ...prev, [r.id]: e.target.value }))}
                                        />
                                        <div className="flex gap-2">
                                            <button className="btn-approve" onClick={() => handleAction(r.id, 'approved')}>
                                                ✓ Approve
                                            </button>
                                            <button className="btn-danger" onClick={() => handleAction(r.id, 'declined')}>
                                                ✕ Decline
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Mark completed for approved */}
                                {r.status === 'approved' && (
                                    <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                                        <button className="btn-secondary text-xs" onClick={() => handleAction(r.id, 'completed')}>
                                            🏁 Mark Completed
                                        </button>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
