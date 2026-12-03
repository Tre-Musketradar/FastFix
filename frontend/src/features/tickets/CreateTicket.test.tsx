import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
import { resetTickets, ticketHandlers } from './ticketHandlers'
import { tenantHandlers } from '../tenants/tenantHandlers'

const server = setupServer(
  ...authHandlers,
  ...pingHandlers,
  ...ticketHandlers,
  ...tenantHandlers,
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => resetTickets())
afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
})
afterAll(() => server.close())

// Felmeddelanden och etiketter: stäm av mot NewTicketPage.tsx och Zod-schemat
const MSG = {
  category: 'Välj en kategori',
  room: 'Ange rum',
  description: 'Beskriv felet',
  masterKey: 'Välj om huvudnyckel får användas',
  serverError: 'Kunde inte skicka felanmälan.',
}

async function submit() {
  fireEvent.click(
    await screen.findByRole('button', { name: 'Skicka felanmälan' }),
  )
}

async function fillForm({ masterKey = true }: { masterKey?: boolean } = {}) {
  fireEvent.change(await screen.findByLabelText('Kategori'), {
    target: { value: 'PLUMBING' },
  })
  fireEvent.change(screen.getByLabelText('Rum'), {
    target: { value: 'Badrum' },
  })
  fireEvent.change(screen.getByLabelText('Beskrivning'), {
    target: { value: 'Duschen läcker vid golvbrunnen.' },
  })
  if (masterKey) fireEvent.click(screen.getByRole('radio', { name: 'Ja' }))
}


    function renderAs(role: string, path: string) {
      const user = testUsers.find((u) => u.role === role)!
      tokenStorage.set(tokenFor(user))
      render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter initialEntries={[path]}>
            <AuthProvider>
              <App />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>,
      )
    }

describe('CreateTicket', () => {
  it('visar felmeddelanden när formuläret skickas tomt', async () => {
    renderAs('TENANT', '/tickets/new')

    await submit()

    expect(await screen.findByText(MSG.category)).toBeTruthy()
    expect(screen.getByText(MSG.room)).toBeTruthy()
    expect(screen.getByText(MSG.description)).toBeTruthy()
    expect(screen.getByText(MSG.masterKey)).toBeTruthy()
  })

  it('kräver att huvudnyckel väljs', async () => {
    renderAs('TENANT', '/tickets/new')

    await fillForm({ masterKey: false })
    await submit()

    expect(await screen.findByText(MSG.masterKey)).toBeTruthy()
    expect(screen.queryByText(MSG.room)).toBeNull()
    expect(screen.queryByText(MSG.description)).toBeNull()
  })

  it('skapar ärendet och visar det i Mina ärenden', async () => {
    renderAs('TENANT', '/tickets/new')

    await fillForm()
    await submit()

    expect(
      await screen.findByRole('button', { name: /Duschen läcker/ }),
    ).toBeTruthy()
  })

  it('skickar förvaltaren till ärendelistan', async () => {
    renderAs('MANAGER', '/tickets/new')

    expect(await screen.findByText('Öppna ärenden')).toBeTruthy()
    expect(
      screen.queryByRole('heading', { name: 'Ny felanmälan' }),
    ).toBeNull()
  })

  it('visar ett fel när servern svarar med 500', async () => {
    server.use(
      http.post(
        '/api/tickets',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    renderAs('TENANT', '/tickets/new')

    await fillForm()
    await submit()

    expect(await screen.findByText(MSG.serverError)).toBeTruthy()
  })

  it('visar knappen Ny felanmälan för hyresgäst', async () => {
    renderAs('TENANT', '/tickets')

    const link = await screen.findByRole('link', { name: 'Ny felanmälan' })
    expect(link.getAttribute('href')).toBe('/tickets/new')
  })
})
