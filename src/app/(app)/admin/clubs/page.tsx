'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Club } from '@/lib/types'

export default function AdminClubsPage() {
    const [clubs, setClubs] = useState<(Club & { member_count?: number })[]>([])
    const [name, setName] = useState('')
    const [contactEmail, setContactEmail] = useState('')
    const [editingId, setEditingId] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => { fetchClubs() }, [])

    async function fetchClubs() {
        const { data } = await supabase
            .from('clubs')
            .select('*, profiles(count)')
            .order('name')

        const mapped = (data || []).map((c: any) => ({
            ...c,
            member_count: c.profiles?.[0]?.count ?? 0,
        }))
        setClubs(mapped)
        setLoading(false)
    }

    function resetForm() {
        setName('')
        setContactEmail('')
        setEditingId(null)
        setError(null)
    }

    function startEdit(club: Club) {
        setEditingId(club.id)
        setName(club.name)
        setContactEmail(club.contact_email || '')
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setError(null)

        if (editingId) {
            const { error: err } = await supabase
                .from('clubs')
                .update({ name, contact_email: contactEmail || null })
                .eq('id', editingId)
            if (err) { setError(err.message); return }
        } else {
            const { error: err } = await supabase
                .from('clubs')
                .insert({ name, contact_email: contactEmail || null })
            if (err) { setError(err.message); return }
        }

        resetForm()
        fetchClubs()
    }

    async function handleDelete(id: string) {
        if (!confirm('Delete this club? Members will be unassigned.')) return
        await supabase.from('clubs').delete().eq('id', id)
        fetchClubs()
    }

    return (
        <div className="animate-fade-in">
            <div className="mb-6">
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Manage Clubs</h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Create, edit, and manage student organizations
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Form */}
                <div className="glass-card p-6">
                    <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                        {editingId ? 'Edit Club' : 'New Club'}
                    </h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="form-label">Club Name</label>
                            <input type="text" className="form-input" placeholder="e.g. Engineering Club"
                                value={name} onChange={e => setName(e.target.value)} required />
                        </div>
                        <div>
                            <label className="form-label">Contact Email</label>
                            <input type="email" className="form-input" placeholder="club@school.edu"
                                value={contactEmail} onChange={e => setContactEmail(e.target.value)} />
                        </div>

                        {error && (
                            <div className="text-xs p-3 rounded-lg" style={{
                                background: 'var(--status-declined-bg)',
                                color: 'var(--status-declined)',
                                border: '1px solid rgba(239, 68, 68, 0.2)',
                            }}>
                                {error}
                            </div>
                        )}

                        <div className="flex gap-2">
                            <button type="submit" className="btn-primary flex-1 justify-center">
                                {editingId ? 'Update' : 'Create Club'}
                            </button>
                            {editingId && (
                                <button type="button" className="btn-secondary" onClick={resetForm}>Cancel</button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Club List */}
                <div className="lg:col-span-2 glass-card overflow-hidden">
                    {loading ? (
                        <div className="p-6 space-y-4">
                            {[1, 2, 3].map(i => <div key={i} className="skeleton h-14 w-full" />)}
                        </div>
                    ) : clubs.length === 0 ? (
                        <div className="text-center py-16">
                            <div className="text-3xl mb-3">🏢</div>
                            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No clubs yet</p>
                        </div>
                    ) : (
                        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                            {clubs.map(c => (
                                <div key={c.id} className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-white/[0.01]">
                                    <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                                        style={{ background: 'rgba(220, 38, 38, 0.06)' }}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fca5a5" strokeWidth="1.8" strokeLinecap="round">
                                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                                            <polyline points="9 22 9 12 15 12 15 22" />
                                        </svg>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                                            {c.name}
                                        </p>
                                        <div className="flex gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                                            <span>{c.member_count} member{c.member_count !== 1 ? 's' : ''}</span>
                                            {c.contact_email && <span>· {c.contact_email}</span>}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button className="action-link" onClick={() => startEdit(c)}>Edit</button>
                                        <button className="action-link" onClick={() => handleDelete(c.id)}
                                            style={{ color: 'var(--status-declined)', background: 'var(--status-declined-bg)' }}>
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
