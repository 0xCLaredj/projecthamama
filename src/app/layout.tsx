import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
    title: 'Classroom Reservation System',
    description: 'Reserve classrooms and amphitheatres for your club events',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    )
}
