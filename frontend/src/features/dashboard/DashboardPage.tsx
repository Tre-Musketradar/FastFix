import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Navigate } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { propertyApi } from '../properties/propertyApi'
import { StatusBadge } from '../../shared/StatusBadge'
import type { TicketStatus } from '../../shared/types'
import {
  categoryLabels,
  formatDate,
  priorityLabels,
} from '../tickets/ticketLabels'
import { dashboardApi } from './dashboardApi'

const statuses: { status: TicketStatus; label: string }[] = [
  { status: 'NEW', label: 'Ny' },
  { status: 'ASSIGNED', label: 'Tilldelad' },
  { status: 'IN_PROGRESS', label: 'Pågår' },
  { status: 'WAITING', label: 'Väntar' },
  { status: 'RESOLVED', label: 'Åtgärdad' },
  { status: 'CLOSED', label: 'Stängd' },
]

type Selection =
  | { kind: 'all' }
  | { kind: 'status'; status: TicketStatus }
  | { kind: 'property'; propertyId: number; propertyName: string }

/** Översikten är bara till för förvaltare. Backend kontrollerar också rollen och ägarskapet. */
export function DashboardPage() {
  const { user } = useAuth()
  if (!user || user.role !== 'MANAGER') {
    return <Navigate to="/tickets" replace />
  }
  return <ManagerDashboard userId={user.id} />
}

function ManagerDashboard({ userId }: { userId: number }) {
  const [selection, setSelection] = useState<Selection>({ kind: 'all' })
  const ticketsQuery = useQuery({
    queryKey: ['tickets', 'overview', userId],
    queryFn: dashboardApi.forManager,
    retry: false,
  })
  const propertiesQuery = useQuery({
    queryKey: ['properties', userId],
    queryFn: propertyApi.list,
    retry: false,
  })

  const allTickets = useMemo(() => ticketsQuery.data ?? [], [ticketsQuery.data])
  const properties = useMemo(
    () =>
      [...(propertiesQuery.data ?? [])].sort((a, b) =>
        a.name.localeCompare(b.name, 'sv'),
      ),
    [propertiesQuery.data],
  )

  const visibleTickets = useMemo(() => {
    if (selection.kind === 'status') {
      return allTickets.filter((ticket) => ticket.status === selection.status)
    }
    if (selection.kind === 'property') {
      return allTickets.filter(
        (ticket) =>
          ticket.propertyId === selection.propertyId &&
          ticket.status !== 'CLOSED',
      )
    }
    return allTickets
  }, [allTickets, selection])

  const heading =
    selection.kind === 'status'
      ? `Ärenden med status ${statuses.find((item) => item.status === selection.status)?.label}`
      : selection.kind === 'property'
        ? `Öppna ärenden i ${selection.propertyName}`
        : 'Alla ärenden'

  if (ticketsQuery.isPending || propertiesQuery.isPending) {
    return <p className="text-slate-600">Laddar översikten…</p>
  }
  if (ticketsQuery.isError || propertiesQuery.isError) {
    return (
      <p role="alert" className="text-red-700">
        Kunde inte hämta översikten. Försök igen senare.
      </p>
    )
  }

  return (
    <section className="flex flex-col gap-7">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Översikt</h1>
        <p className="mt-1 text-slate-600">
          Se ärendeläget i dina fastigheter. Klicka på ett antal för att visa
          ärendena.
        </p>
      </div>

      <section
        aria-labelledby="status-summary-title"
        className="flex flex-col gap-3"
      >
        <h2 id="status-summary-title" className="text-lg font-semibold">
          Ärenden per status
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {statuses.map(({ status, label }) => {
            const count = allTickets.filter(
              (ticket) => ticket.status === status,
            ).length
            const selected =
              selection.kind === 'status' && selection.status === status
            return (
              <div
                key={status}
                className={`rounded-xl border p-4 shadow-sm ${
                  selected
                    ? 'border-blue-600 bg-blue-50'
                    : status === 'NEW' && count > 0
                      ? 'border-blue-300 bg-blue-50'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <p className="text-sm text-slate-600">{label}</p>
                <button
                  type="button"
                  aria-label={`Visa ärenden med status ${label}: ${count}`}
                  aria-pressed={selected}
                  onClick={() => setSelection({ kind: 'status', status })}
                  className="mt-1 rounded text-2xl font-bold text-blue-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  {count}
                </button>
              </div>
            )
          })}
        </div>
      </section>

      <section
        aria-labelledby="property-summary-title"
        className="flex flex-col gap-3"
      >
        <h2 id="property-summary-title" className="text-lg font-semibold">
          Öppna ärenden per fastighet
        </h2>
        {properties.length === 0 ? (
          <p className="rounded-xl bg-white p-5 text-slate-600 shadow-sm">
            Du har inga registrerade fastigheter.
          </p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <ul className="divide-y divide-slate-200">
              {properties.map((property) => {
                const count = allTickets.filter(
                  (ticket) =>
                    ticket.propertyId === property.id &&
                    ticket.status !== 'CLOSED',
                ).length
                const selected =
                  selection.kind === 'property' &&
                  selection.propertyId === property.id
                return (
                  <li
                    key={property.id}
                    className="flex items-center justify-between gap-4 px-5 py-3"
                  >
                    <span className="font-medium">{property.name}</span>
                    <button
                      type="button"
                      aria-label={`Visa öppna ärenden i ${property.name}: ${count}`}
                      aria-pressed={selected}
                      onClick={() =>
                        setSelection({
                          kind: 'property',
                          propertyId: property.id,
                          propertyName: property.name,
                        })
                      }
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 font-bold text-blue-800 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                    >
                      {count}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </section>

      <section
        aria-labelledby="dashboard-tickets-heading"
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="dashboard-tickets-heading"
              className="text-lg font-semibold"
              aria-live="polite"
            >
              {heading}
            </h2>
            <p className="text-sm text-slate-600" role="status">
              {visibleTickets.length} ärenden i urvalet
            </p>
          </div>
          {selection.kind !== 'all' && (
            <button
              type="button"
              onClick={() => setSelection({ kind: 'all' })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              Visa alla ärenden
            </button>
          )}
        </div>
        {visibleTickets.length === 0 ? (
          <p className="rounded-xl bg-white p-5 text-slate-600 shadow-sm">
            Inga ärenden i det här urvalet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Ärende
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Fastighet
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Lägenhet
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Kategori
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Prioritet
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Tekniker
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {visibleTickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className={ticket.status === 'NEW' ? 'bg-blue-50' : ''}
                  >
                    <td className="px-4 py-3">
                      <span className="font-semibold">#{ticket.id}</span>
                      <p className="line-clamp-2 max-w-56">
                        {ticket.description}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(ticket.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">{ticket.propertyName}</td>
                    <td className="px-4 py-3">{ticket.apartmentNumber}</td>
                    <td className="px-4 py-3">
                      {categoryLabels[ticket.category]}
                    </td>
                    <td className="px-4 py-3">
                      {priorityLabels[ticket.priority]}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="px-4 py-3">
                      {ticket.assignedTechnicianName ?? 'Ej tilldelad'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}
