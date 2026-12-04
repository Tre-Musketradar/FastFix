import { Link } from 'react-router'
import { useAuth } from '../auth/useAuth'
import type { Role } from '../../shared/types'
import { MyTickets } from './MyTickets'
import { ManagerOpenTickets } from './ManagerOpenTickets'
import { TechnicianTickets } from './TechnicianTickets'
import { MyApartment } from '../tenants/MyApartment'

// Startsidan för varje roll: hyresgästens ärenden (story 7), teknikerns uppdrag
// (story 10) och förvaltarens öppna ärenden (story 8).
const titles: Record<Role, { title: string; text: string }> = {
  TENANT: {
    title: 'Mina ärenden',
    text: 'Här ser du dina felanmälningar och hur det går med dem.',
  },
  TECHNICIAN: {
    title: 'Mina uppdrag',
    text: 'Här ser du ärendena som du har fått.',
  },
  MANAGER: {
    title: 'Öppna ärenden',
    text: 'Här ser du alla ärenden som inte är stängda.',
  },
}

export function TicketsPage() {
  const { user } = useAuth()
  if (!user) return null

  const { title, text } = titles[user.role]
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-slate-600">{text}</p>
      </div>
      {user.role === 'TENANT' && (
        <Link
          to="/tickets/new"
          className="self-start rounded-md bg-[#0052CC] px-4 py-2 font-medium text-white"
        >
          Ny felanmälan
        </Link>
      )}
      {user.role === 'TENANT' && <MyApartment userId={user.id} />}
      {user.role === 'TENANT' && <MyTickets userId={user.id} />}
      {user.role === 'TECHNICIAN' && <TechnicianTickets userId={user.id} />}
      {user.role === 'MANAGER' && <ManagerOpenTickets userId={user.id} />}
    </section>
  )
}
