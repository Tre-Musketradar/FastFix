import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest'
import App from '../../App'
import { tokenStorage } from '../../shared/apiClient'
import { AuthProvider } from '../auth/AuthProvider'
import { authHandlers, testUsers, tokenFor } from '../auth/authHandlers'
import {
  propertyHandlers,
  resetProperties,
} from '../properties/propertyHandlers'
import type { ManagerOpenTicket } from '../tickets/ticketApi'
import { resetManagerTickets, ticketHandlers } from '../tickets/ticketHandlers'

const server = setupServer(
  ...authHandlers,
  ...propertyHandlers,
  ...ticketHandlers,
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  resetManagerTickets()
  resetProperties()
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
})
afterAll(() => server.close())

const sample: ManagerOpenTicket[] = [
  {
    id: 21,
    propertyId: 10,
    propertyName: 'Solrosen',
    apartmentId: 100,
    apartmentNumber: '1001',
    category: 'PLUMBING',
    priority: 'NORMAL',
    status: 'NEW',
    description: 'Kranen läcker',
    assignedTo: null,
    assignedTechnicianName: null,
    createdAt: '2026-11-25T10:00:00Z',
  },
  {
    id: 22,
    propertyId: 11,
    propertyName: 'Björken',
    apartmentId: 110,
    apartmentNumber: '2002',
    category: 'ELECTRICAL',
    priority: 'HIGH',
    status: 'ASSIGNED',
    description: 'Lampan fungerar inte',
    assignedTo: 3,
    assignedTechnicianName: 'Ali Hassan',
    createdAt: '2026-11-25T11:00:00Z',
  },
  {
    id: 23,
    propertyId: 10,
    propertyName: 'Solrosen',
    apartmentId: 100,
    apartmentNumber: '1001',
    category: 'OTHER',
    priority: 'LOW',
    status: 'CLOSED',
    description: 'Avslutat ärende',
    assignedTo: 3,
    assignedTechnicianName: 'Ali Hassan',
    createdAt: '2026-11-25T09:00:00Z',
  },
]

function renderAs(role: 'MANAGER' | 'TENANT' | 'TECHNICIAN') {
  const user = testUsers.find((candidate) => candidate.role === role)!
  tokenStorage.set(tokenFor(user))
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={['/dashboard']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function seedOverview() {
  resetManagerTickets([
    ...sample,
    {
      ...sample[0],
      id: 99,
      propertyId: 13,
      propertyName: 'Andras fastighet',
      description: 'Ska inte visas',
    },
  ])
  resetProperties([
    { id: 10, name: 'Solrosen', address: 'Solrosvägen 1', ownerId: 1 },
    { id: 11, name: 'Björken', address: 'Björkvägen 2', ownerId: 1 },
    { id: 12, name: 'Eken', address: 'Ekvägen 3', ownerId: 1 },
    { id: 13, name: 'Andras fastighet', address: 'Annans väg 4', ownerId: 99 },
  ])
}

describe('DashboardPage – issue #25', () => {
  it('räknar alla statusar inklusive stängda ärenden', async () => {
    seedOverview()
    renderAs('MANAGER')
    expect(
      await screen.findByRole('heading', { name: 'Ärenden per status' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Visa ärenden med status Ny: 1' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', {
        name: 'Visa ärenden med status Tilldelad: 1',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Visa ärenden med status Pågår: 0' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Visa ärenden med status Väntar: 0' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', {
        name: 'Visa ärenden med status Åtgärdad: 0',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Visa ärenden med status Stängd: 1' }),
    ).toBeTruthy()
    expect(screen.getByText('3 ärenden i urvalet')).toBeTruthy()
    expect(screen.queryByText('Ska inte visas')).toBeNull()
  })

  it('räknar bara öppna ärenden per fastighet och visar även fastigheter med noll', async () => {
    seedOverview()
    renderAs('MANAGER')
    expect(
      await screen.findByRole('button', {
        name: 'Visa öppna ärenden i Solrosen: 1',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Visa öppna ärenden i Björken: 1' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Visa öppna ärenden i Eken: 0' }),
    ).toBeTruthy()
    expect(screen.queryByText('Andras fastighet')).toBeNull()
  })

  it('filtrerar listan när man klickar på ett statusantal och kan visa alla igen', async () => {
    seedOverview()
    renderAs('MANAGER')
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Visa ärenden med status Stängd: 1',
      }),
    )
    expect(
      screen.getByRole('heading', { name: 'Ärenden med status Stängd' }),
    ).toBeTruthy()
    const table = screen.getByRole('table')
    expect(within(table).getByText('Avslutat ärende')).toBeTruthy()
    expect(within(table).queryByText('Kranen läcker')).toBeNull()
    expect(within(table).getAllByRole('row')).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: 'Visa alla ärenden' }))
    expect(within(table).getAllByRole('row')).toHaveLength(4)
    expect(within(table).getByText('Kranen läcker')).toBeTruthy()
  })

  it('filtrerar en fastighets öppna ärenden och utesluter dess stängda', async () => {
    seedOverview()
    renderAs('MANAGER')
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Visa öppna ärenden i Solrosen: 1',
      }),
    )
    expect(
      screen.getByRole('heading', { name: 'Öppna ärenden i Solrosen' }),
    ).toBeTruthy()
    const table = screen.getByRole('table')
    expect(within(table).getByText('Kranen läcker')).toBeTruthy()
    expect(within(table).queryByText('Avslutat ärende')).toBeNull()
    expect(within(table).queryByText('Lampan fungerar inte')).toBeNull()
    expect(within(table).getAllByRole('row')).toHaveLength(2)
  })

  it('visar tomt urval när man klickar på siffran noll', async () => {
    seedOverview()
    renderAs('MANAGER')
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Visa öppna ärenden i Eken: 0',
      }),
    )
    expect(screen.getByText('Inga ärenden i det här urvalet.')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('visar serverfel för översikten', async () => {
    server.use(
      http.get(
        '/api/dashboard/manager',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    renderAs('MANAGER')
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Kunde inte hämta översikten. Försök igen senare.',
    )
  })

  it.each(['TENANT', 'TECHNICIAN'] as const)(
    '%s omdirigeras från /dashboard',
    async (role) => {
      seedOverview()
      renderAs(role)
      expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy()
      expect(
        screen.queryByRole('heading', { name: 'Ärenden per status' }),
      ).toBeNull()
      expect(screen.queryByRole('link', { name: 'Översikt' })).toBeNull()
    },
  )
})
