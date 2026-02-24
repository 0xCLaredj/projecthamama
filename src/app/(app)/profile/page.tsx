'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile, Club } from '@/lib/types'

export default function ProfilePage() {
    const [profile, setProfile] = useState<Profile | null>(null)
    const [club, setClub] = useState<Club | null>(null)
    const [fullName, setFullName] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [success, setSuccess] = useState(false)
    const supabase = createClient()

    useEffect(() => {
        async function fetch() {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { data: prof } = await supabase
                .from('profiles').select('*').eq('id', user.id).single()

            if (prof) {
                setProfile(prof)
                setFullName(prof.full_name || '')

                if (prof.club_id) {
                    const { data: c } = await supabase
                        .from('clubs').select('*').eq('id', prof.club_id).single()
                    setClub(c)
                }
            }
            setLoading(false)
        }
        fetch()
    }, [])

    async function handleSave(e: React.FormEvent) {
        e.preventDefault()
        if (!profile) return
        setSaving(true)
        setSuccess(false)

        await supabase
            .from('profiles')
            .update({ full_name: fullName })
            .eq('id', profile.id)

        setSaving(false)
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
    }

    const roleLabels: Record<string, string> = {
        super_admin: 'Super Admin',
        admin: 'Admin',
        club_member: 'Club Member',
    }

    if (loading) {
        return (
            <div className="max-w-lg mx-auto space-y-4 pt-8">
                <div className="skeleton h-8 w-48" />
                <div className="skeleton h-64 w-full" />
            </div>
        )
    }

    return (
        <div className="max-w-lg mx-auto animate-fade-in">
            <div className="mb-6">
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Profile</h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Manage your account information
                </p>
            </div>

            {/* Profile Card */}
            <div className="glass-card p-8">
                <div className="glow-line" />

                {/* Avatar */}
                <div className="flex items-center gap-4 mb-8">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white"
                        style={{ background: 'var(--accent-gradient)', boxShadow: '0 4px 16px rgba(220, 38, 38, 0.25)' }}>
                        {(profile?.full_name || '?').charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <p className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {profile?.full_name || 'User'}
                        </p>
                        <span className="badge badge-red">{roleLabels[profile?.role || ''] || profile?.role}</span>
                    </div>
                </div>

                <form onSubmit={handleSave} className="space-y-5">
                    <div>
                        <label className="form-label">Full Name</label>
                        <input type="text" className="form-input" value={fullName}
                            onChange={e => setFullName(e.target.value)} />
                    </div>

                    <div>
                        <label className="form-label">Role</label>
                        <input type="text" className="form-input" value={roleLabels[profile?.role || ''] || profile?.role || ''}
                            disabled />
                    </div>

                    <div>
                        <label className="form-label">Club</label>
                        <input type="text" className="form-input" value={club?.name || 'Not assigned'}
                            disabled />
                    </div>

                    {success && (
                        <div className="text-sm p-3 rounded-lg" style={{
                            background: 'var(--status-approved-bg)',
                            color: 'var(--status-approved)',
                            border: '1px solid rgba(34, 197, 94, 0.2)',
                        }}>
                            ✓ Profile updated successfully
                        </div>
                    )}

                    <button type="submit" disabled={saving} className="btn-primary w-full justify-center">
                        {saving ? (
                            <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : 'Save Changes'}
                    </button>
                </form>
            </div>
        </div>
    )
}
