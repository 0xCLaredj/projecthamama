'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Club } from '@/lib/types'

interface UserRow {
    id: string
    full_name: string | null
    role: string
    club_id: string | null
    email?: string
}

export default function AdminUsersPage() {
    const [users, setUsers] = useState<UserRow[]>([])
    const [clubs, setClubs] = useState<Club[]>([])
    const [editingUser, setEditingUser] = useState<string | null>(null)
    const [editRole, setEditRole] = useState('')
    const [editClub, setEditClub] = useState('')
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => { fetchData() }, [])

    async function fetchData() {
        const [{ data: profiles }, { data: clubList }] = await Promise.all([
            supabase.from('profiles').select('*').order('role'),
            supabase.from('clubs').select('*').order('name'),
        ])
        setUsers(profiles || [])
        setClubs(clubList || [])
        setLoading(false)
    }

    function startEdit(user: UserRow) {
        setEditingUser(user.id)
        setEditRole(user.role)
        setEditClub(user.club_id || '')
    }

    async function saveEdit(userId: string) {
        await supabase
            .from('profiles')
            .update({ role: editRole, club_id: editClub || null })
            .eq('id', userId)

        setEditingUser(null)
        fetchData()
    }

    const roleOptions = ['club_member', 'admin', 'super_admin']
    const roleLabels: Record<string, string> = {
        super_admin: 'Super Admin',
        admin: 'Admin',
        club_member: 'Member',
    }
    const roleBadgeClass: Record<string, string> = {
        super_admin: 'badge-red',
        admin: 'status-pending',
        club_member: 'badge-muted',
    }

    return (
        <div className="animate-fade-in">
            <div className="mb-6">
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Manage Users</h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Edit roles and club assignments
                </p>
            </div>

            <div className="glass-card overflow-hidden">
                {loading ? (
                    <div className="p-6 space-y-4">
                        {[1, 2, 3].map(i => <div key={i} className="skeleton h-14 w-full" />)}
                    </div>
                ) : users.length === 0 ? (
                    <div className="text-center py-16">
                        <div className="text-3xl mb-3">👥</div>
                        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No users found</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                    <th className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>User</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Role</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Club</th>
                                    <th className="text-right px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(u => (
                                    <tr key={u.id} className="transition-colors hover:bg-white/[0.01]"
                                        style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                                                    style={{ background: 'rgba(220, 38, 38, 0.08)', color: '#fca5a5' }}>
                                                    {(u.full_name || '?').charAt(0).toUpperCase()}
                                                </div>
                                                <span style={{ color: 'var(--text-primary)' }}>{u.full_name || 'Unnamed'}</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            {editingUser === u.id ? (
                                                <select className="form-input text-xs" style={{ width: 'auto', padding: '0.375rem 0.5rem' }}
                                                    value={editRole} onChange={e => setEditRole(e.target.value)}>
                                                    {roleOptions.map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}
                                                </select>
                                            ) : (
                                                <span className={`badge ${roleBadgeClass[u.role] || 'badge-muted'}`}>
                                                    {roleLabels[u.role] || u.role}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-4">
                                            {editingUser === u.id ? (
                                                <select className="form-input text-xs" style={{ width: 'auto', padding: '0.375rem 0.5rem' }}
                                                    value={editClub} onChange={e => setEditClub(e.target.value)}>
                                                    <option value="">None</option>
                                                    {clubs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                </select>
                                            ) : (
                                                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                                    {clubs.find(c => c.id === u.club_id)?.name || '—'}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            {editingUser === u.id ? (
                                                <div className="flex gap-2 justify-end">
                                                    <button className="action-link" onClick={() => saveEdit(u.id)}>Save</button>
                                                    <button className="action-link" style={{ color: 'var(--text-muted)', background: 'var(--bg-input)' }}
                                                        onClick={() => setEditingUser(null)}>Cancel</button>
                                                </div>
                                            ) : (
                                                <button className="action-link" onClick={() => startEdit(u)}>Edit</button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}
