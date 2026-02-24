'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'

interface SidebarProps {
    profile: Profile
}

const roleLabels: Record<string, string> = {
    super_admin: 'Super Admin',
    admin: 'Admin',
    club_member: 'Member',
}

const roleBadgeStyles: Record<string, { bg: string; color: string; border: string }> = {
    super_admin: { bg: 'rgba(220, 38, 38, 0.12)', color: '#fca5a5', border: 'rgba(220, 38, 38, 0.2)' },
    admin: { bg: 'rgba(245, 158, 11, 0.1)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.2)' },
    club_member: { bg: 'rgba(255, 255, 255, 0.04)', color: '#8a8a9a', border: 'rgba(255, 255, 255, 0.06)' },
}

export default function Sidebar({ profile }: SidebarProps) {
    const pathname = usePathname()
    const router = useRouter()
    const supabase = createClient()
    const isAdminOrSuper = profile.role === 'admin' || profile.role === 'super_admin'

    async function handleLogout() {
        await supabase.auth.signOut()
        router.push('/login')
        router.refresh()
    }

    const navItems = [
        {
            label: 'Dashboard',
            href: '/dashboard',
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
            ),
        },
        {
            label: 'Reservations',
            href: '/reservations',
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
            ),
        },
        {
            label: 'Profile',
            href: '/profile',
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                </svg>
            ),
        },
    ]

    const adminItems = [
        {
            label: 'All Reservations',
            href: '/admin/reservations',
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
            ),
        },
        {
            label: 'Manage Users',
            href: '/admin/users',
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
            ),
        },
        {
            label: 'Manage Clubs',
            href: '/admin/clubs',
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
            ),
        },
    ]

    return (
        <aside className="fixed left-0 top-0 h-screen flex flex-col" style={{
            width: '256px',
            background: 'var(--bg-sidebar)',
            borderRight: '1px solid var(--border-subtle)',
            zIndex: 50,
        }}>
            {/* Brand */}
            <div className="p-5 pb-4" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                        style={{ background: 'var(--accent-gradient)', boxShadow: '0 2px 12px rgba(220, 38, 38, 0.3)' }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                    </div>
                    <div>
                        <h1 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>ReserveRoom</h1>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Booking System</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {/* Main nav */}
                <p className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Main
                </p>
                {navItems.map((item) => (
                    <Link key={item.href} href={item.href}
                        className={`nav-link ${pathname === item.href ? 'active' : ''}`}>
                        {item.icon}
                        <span>{item.label}</span>
                    </Link>
                ))}

                {/* Admin section */}
                {isAdminOrSuper && (
                    <>
                        <div className="divider" style={{ margin: '0.75rem 0' }} />
                        <p className="px-3 pt-1 pb-1 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                            Admin
                        </p>
                        {adminItems.map((item) => (
                            <Link key={item.href} href={item.href}
                                className={`nav-link ${pathname === item.href || pathname.startsWith(item.href + '/') ? 'active' : ''}`}>
                                {item.icon}
                                <span>{item.label}</span>
                            </Link>
                        ))}
                    </>
                )}
            </nav>

            {/* User footer */}
            <div className="p-4" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                        style={{ background: 'var(--accent-gradient)' }}>
                        {(profile.full_name || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                            {profile.full_name || 'User'}
                        </p>
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full inline-block mt-0.5"
                            style={{
                                background: roleBadgeStyles[profile.role]?.bg,
                                color: roleBadgeStyles[profile.role]?.color,
                                border: `1px solid ${roleBadgeStyles[profile.role]?.border}`,
                            }}>
                            {roleLabels[profile.role] || profile.role}
                        </span>
                    </div>
                </div>
                <button onClick={handleLogout}
                    className="w-full text-xs font-medium py-2 rounded-lg transition-all flex items-center justify-center gap-2"
                    style={{
                        color: 'var(--text-secondary)',
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border-subtle)',
                        cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = '#fca5a5'; e.currentTarget.style.borderColor = 'rgba(220, 38, 38, 0.2)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border-subtle)' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    Sign Out
                </button>
            </div>
        </aside>
    )
}
