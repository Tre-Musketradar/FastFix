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
import { pingHandlers } from '../ping/pingHandlers'
import { tenantHandlers } from '../tenants/tenantHandlers'
import type {
  ManagerOpenTicket,
  TechnicianTicket,
  Ticket,
  TicketComment,
} from './ticketApi'
import {
  resetManagerTickets,
  resetTechnicianTickets,
  resetTicketComments,
  resetTicketHistories,
  resetTickets,
  ticketHandlers,
} from './ticketHandlers'

const server = setupServer(
  ...authHandlers,
  ...pingHandlers,
  ...ticketHandlers,
  ...tenantHandlers,
)

const tenantTicket: Ticket = {
  id: 42,
  apartmentId: 1,
  createdBy: 6,
  assignedTo: 3,
  category: 'APPLIANCES',
  priority: 'HIGH',
  status: 'IN_PROGRESS',
  room: 'Kök',
  description: 'Spisen värmer inte',
  masterKeyAllowed: false,
  createdAt: '2026-11-20T07:00:00Z',
  closedAt: null,
}
const managerTicket: ManagerOpenTicket = {
  id: 42,
  propertyId: 1,
  propertyName: 'Solrosen',
  apartmentId: 1,
  apartmentNumber: '1001',
  category: 'APPLIANCES',
  priority: 'HIGH',
  status: 'IN_PROGRESS',
  description: tenantTicket.description,
  assignedTo: 3,
  assignedTechnicianName: 'Ali Hassan',
  createdAt: tenantTicket.createdAt,
}
const technicianTicket: TechnicianTicket = {
  id: 42,
  propertyName: 'Solrosen',
  propertyAddress: 'Solrosvägen 12',
  apartmentNumber: '1001',
  floor: 1,
  category: 'APPLIANCES',
  priority: 'HIGH',
  status: 'IN_PROGRESS',
  description: tenantTicket.description,
  masterKeyAllowed: false,
  createdAt: tenantTicket.createdAt,
}
// Äldst först, som backend skickar dem
const comments: TicketComment[] = [
  {
    id: 7,
    authorId: 6,
    authorName: 'Anna Karlsson',
    authorRole: 'TENANT',
    body: 'Det gäller de två främre plattorna.',
    createdAt: '2026-11-21T08:00:00Z',
  },
  {
    id: 8,
    authorId: 3,
    authorName: 'Ali Hassan',
    authorRole: 'TECHNICIAN',
    body: 'Bytt två plattor. Hör av dig om något inte fungerar.',
    createdAt: '2026-11-22T09:30:00Z',
  },
]

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  resetTickets([tenantTicket])
  resetManagerTickets([managerTicket])
  resetTechnicianTickets([technicianTicket])
  resetTicketHistories()
  resetTicketComments({ 42: comments })
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
})
afterAll(() => server.close())

function renderAs(role: 'TENANT' | 'TECHNICIAN' | 'MANAGER') {
  const user = testUsers.find((candidate) => candidate.role === role)!
  tokenStorage.set(tokenFor(user))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/tickets']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/** Öppnar ärendet på rollens startsida och returnerar kommentarsdelen. */
async function openComments(role: 'TENANT' | 'TECHNICIAN' | 'MANAGER') {
  renderAs(role)
  if (role === 'TENANT') {
    fireEvent.click(
      await screen.findByRole('button', { name: /Spisen värmer inte/ }),
    )
  } else {
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Visa historik och kommentarer för ärende #42',
      }),
    )
  }
  return screen.findByRole('region', { name: 'Kommentarer för ärende #42' })
}

function write(section: HTMLElement, text: string) {
  fireEvent.change(within(section).getByLabelText('Ny kommentar'), {
    target: { value: text },
  })
  fireEvent.click(
    within(section).getByRole('button', { name: 'Skicka kommentar' }),
  )
}

describe('Kommentera ärende (#23)', () => {
  it('visar kommentarerna med namn och tid, äldst först', async () => {
    const section = await openComments('TENANT')
    expect(
      await within(section).findByText('Det gäller de två främre plattorna.'),
    ).toBeTruthy()

    const items = within(section).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    // Hyresgästens egen kommentar visas som "Du"
    expect(within(items[0]).getByText('Du')).toBeTruthy()
    expect(within(items[0]).getByText(/21 nov/)).toBeTruthy()
    expect(within(items[1]).getByText('Ali Hassan, tekniker')).toBeTruthy()
    expect(within(items[1]).getByText(/22 nov/)).toBeTruthy()
    expect(within(items[1]).getByText(/Bytt två plattor/)).toBeTruthy()
  })

  it('hyresgästen skriver en kommentar som hamnar sist', async () => {
    const section = await openComments('TENANT')
    await within(section).findByText('Det gäller de två främre plattorna.')

    write(section, '  Tack, nu fungerar den!  ')

    expect(
      await within(section).findByText('Tack, nu fungerar den!'),
    ).toBeTruthy()
    const items = within(section).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(within(items[2]).getByText('Du')).toBeTruthy()
    expect(
      (within(section).getByLabelText('Ny kommentar') as HTMLTextAreaElement)
        .value,
    ).toBe('')
  })

  it('en tom kommentar går inte att skicka', async () => {
    const section = await openComments('TENANT')
    await within(section).findByText('Det gäller de två främre plattorna.')

    write(section, '   ')

    expect(
      await within(section).findByText('Kommentaren får inte vara tom'),
    ).toBeTruthy()
    expect(within(section).getAllByRole('listitem')).toHaveLength(2)
  })

  it('teknikern ser och skriver kommentarer', async () => {
    const section = await openComments('TECHNICIAN')
    const items = await within(section).findAllByRole('listitem')
    expect(within(items[0]).getByText('Anna Karlsson, hyresgäst')).toBeTruthy()
    expect(within(items[1]).getByText('Du')).toBeTruthy()

    write(section, 'Jag kommer på torsdag.')

    expect(
      await within(section).findByText('Jag kommer på torsdag.'),
    ).toBeTruthy()
    expect(within(section).getAllByRole('listitem')).toHaveLength(3)
  })

  it('förvaltaren ser och skriver kommentarer', async () => {
    const section = await openComments('MANAGER')
    const items = await within(section).findAllByRole('listitem')
    expect(within(items[0]).getByText('Anna Karlsson, hyresgäst')).toBeTruthy()
    expect(within(items[1]).getByText('Ali Hassan, tekniker')).toBeTruthy()

    write(section, 'Vi ställer in en lånespis.')

    expect(
      await within(section).findByText('Vi ställer in en lånespis.'),
    ).toBeTruthy()
  })

  it('visar ett tomt läge när det inte finns några kommentarer', async () => {
    resetTicketComments()
    const section = await openComments('TENANT')
    expect(
      await within(section).findByText('Inga kommentarer ännu.'),
    ).toBeTruthy()
  })

  it('visar fel och behåller texten när kommentaren inte kan skickas', async () => {
    server.use(
      http.post(
        '/api/tickets/:ticketId/comments',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const section = await openComments('TENANT')
    await within(section).findByText('Det gäller de två främre plattorna.')

    write(section, 'Hallå?')

    expect(
      await within(section).findByText(
        'Kunde inte skicka kommentaren. Försök igen.',
      ),
    ).toBeTruthy()
    expect(
      (within(section).getByLabelText('Ny kommentar') as HTMLTextAreaElement)
        .value,
    ).toBe('Hallå?')
    expect(within(section).getAllByRole('listitem')).toHaveLength(2)
  })

  it('visar fel när kommentarerna inte kan hämtas', async () => {
    server.use(
      http.get(
        '/api/tickets/:ticketId/comments',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const section = await openComments('TENANT')
    expect(
      await within(section).findByText('Kunde inte hämta kommentarerna.'),
    ).toBeTruthy()
  })
})
