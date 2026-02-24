'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function NewReservationPage() {
    const [spaceType, setSpaceType] = useState('')
    const [date, setDate] = useState('')
    const [startTime, setStartTime] = useState('')
    const [endTime, setEndTime] = useState('')
    const [description, setDescription] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const router = useRouter()
    const supabase = createClient()

    // Tomorrow's date for min value
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const minDate = tomorrow.toISOString().split('T')[0]

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError(null)

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { setError('Not authenticated'); setLoading(false); return }

        const { data: profile } = await supabase
            .from('profiles').select('club_id').eq('id', user.id).single()

        if (!profile?.club_id) {
            setError('You must be assigned to a club to create reservations.')
            setLoading(false)
            return
        }

        const { error: insertError } = await supabase.from('reservations').insert({
            club_id: profile.club_id,
            requested_by: user.id,
            space_type: spaceType,
            reservation_date: date,
            start_time: startTime,
            end_time: endTime,
            description: description || null,
        })

        if (insertError) {
            // Map known trigger errors to user-friendly messages
            const msg = insertError.message
            if (msg.includes('already booked')) {
                setError('⚠️ This space is already booked for the selected time slot. Please choose a different time.')
            } else if (msg.includes('rate limit') || msg.includes('too quickly')) {
                setError('⏳ You\'re creating reservations too quickly. Please wait a minute and try again.')
            } else {
                setError(msg)
            }
            setLoading(false)
            return
        }

        router.push('/reservations')
    }

    const spaceOptions = [
        'Amphitheatre A',
        'Amphitheatre B',
        'Conference Room 101',
        'Conference Room 102',
        'Lecture Hall C',
        'Meeting Room 201',
    ]

    return (
        <div className="max-w-xl mx-auto animate-fade-in">
            <div className="mb-6">
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                    New Reservation
                </h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Request a room or amphitheatre booking
                </p>
            </div>

            <div className="glass-card p-8">
                <div className="glow-line" />
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="form-label">Space</label>
                        <select className="form-input" value={spaceType} onChange={e => setSpaceType(e.target.value)} required>
                            <option value="">Select a space...</option>
                            {spaceOptions.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="form-label">Date</label>
                        <input type="date" className="form-input" value={date} onChange={e => setDate(e.target.value)}
                            min={minDate} required />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="form-label">Start Time</label>
                            <input type="time" className="form-input" value={startTime}
                                onChange={e => setStartTime(e.target.value)} required />
                        </div>
                        <div>
                            <label className="form-label">End Time</label>
                            <input type="time" className="form-input" value={endTime}
                                onChange={e => setEndTime(e.target.value)} required />
                        </div>
                    </div>

                    <div>
                        <label className="form-label">Description (optional)</label>
                        <textarea className="form-input" rows={3} placeholder="What's the booking for?"
                            value={description} onChange={e => setDescription(e.target.value)}
                            style={{ resize: 'vertical', minHeight: '80px' }} />
                    </div>

                    {error && (
                        <div className="text-sm p-3 rounded-lg" style={{
                            background: 'var(--status-declined-bg)',
                            color: 'var(--status-declined)',
                            border: '1px solid rgba(239, 68, 68, 0.2)',
                        }}>
                            {error}
                        </div>
                    )}

                    <div className="flex gap-3 pt-2">
                        <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
                            {loading ? (
                                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : 'Submit Request'}
                        </button>
                        <button type="button" className="btn-secondary" onClick={() => router.back()}>
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
