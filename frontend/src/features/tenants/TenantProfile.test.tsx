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
import { tenantHandlers } from './tenantHandlers'
import { tokenStorage } from '../../shared/apiClient'
import { AuthProvider } from '../auth/AuthProvider'
import { authHandlers, testUsers, tokenFor } from '../auth/authHandlers'
import { pingHandlers } from '../ping/pingHandlers'
import { ticketHandlers } from '../tickets/ticketHandlers'
import {
  apartmentHandlers,
  resetApartments,
} from '../properties/apartmentHandlers'
import {
  propertyHandlers,
  resetProperties,
} from '../properties/propertyHandlers'
import {
  tenantProfileHandlers,
  resetTenantProfiles,
} from './tenantProfileHandlers'

const manager = testUsers.find((user) => user.role === 'MANAGER')!
const ownerProperty = {
  id: 1,
  name: 'Solrosen',
  address: 'Solrosvägen 1',
  ownerId: manager.id,
}
const tenantApartment = {
  id: 4,
  propertyId: 1,
  number: '1102',
  floor: 1,
  tenantId: 9,
}
const freeApartment = {
  id: 5,
  propertyId: 1,
  number: '1103',
  floor: 1,
  tenantId: null,
}
const profile = {
  apartmentId: 4,
  tenantId: 9,
  name: 'Anna Andersson',
  phone: '070-123 45 67',
  email: 'anna@example.com',
}

const server = setupServer(
  ...authHandlers,
  ...pingHandlers,
  ...ticketHandlers,
  ...propertyHandlers,
  ...apartmentHandlers,
  ...tenantProfileHandlers,
  ...tenantHandlers,
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  resetProperties([ownerProperty])
  resetApartments([tenantApartment, freeApartment])
  resetTenantProfiles([profile])
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
})
afterAll(() => server.close())

function renderAs(role = 'MANAGER') {
  const user = testUsers.find((candidate) => candidate.role === role)!
  tokenStorage.set(tokenFor(user))
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={['/properties/1']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Tenant profile – #93', () => {
  it('öppnar nuvarande hyresgästs namn, telefon och e-post från rätt lägenhet', async () => {
    renderAs()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Visa hyresgäst' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Hyresgästprofil för lägenhet 1102',
    })
    expect(await within(dialog).findByText('Anna Andersson')).toBeDefined()
    expect(within(dialog).getByText('070-123 45 67')).toBeDefined()
    expect(within(dialog).getByText('anna@example.com')).toBeDefined()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Stäng' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('visar Ej angivet för saknad telefon och e-post', async () => {
    resetTenantProfiles([{ ...profile, phone: null, email: null }])
    renderAs()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Visa hyresgäst' }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findAllByText('Ej angivet')).toHaveLength(2)
    expect(within(dialog).getByText('Anna Andersson')).toBeDefined()
  })

  it('ingen profilknapp för lägenhet utan hyresgäst', async () => {
    resetApartments([freeApartment])
    renderAs()
    expect(await screen.findByText('Lägenhet 1103')).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Visa hyresgäst' })).toBeNull()
  })

  it('visar fel när profilen inte går att hämta', async () => {
    server.use(
      http.get(
        '/api/properties/:propertyId/apartments/:apartmentId/tenant-profile',
        () => HttpResponse.json({ message: 'Serverfel' }, { status: 500 }),
      ),
    )
    renderAs()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Visa hyresgäst' }),
    )
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Kunde inte hämta hyresgästprofilen.',
    )
  })

  it.each(['TENANT', 'TECHNICIAN'])(
    '%s får inte öppna profilen',
    async (role) => {
      renderAs(role)
      const heading = role === 'TENANT' ? 'Mina ärenden' : 'Mina uppdrag'
      expect(
        await screen.findByRole('heading', { name: heading }),
      ).toBeDefined()
      expect(
        screen.queryByRole('button', { name: 'Visa hyresgäst' }),
      ).toBeNull()
    },
  )

  it('visar inte profil om förvaltaren inte äger fastigheten', async () => {
    resetProperties([{ ...ownerProperty, ownerId: 999 }])
    renderAs()
    expect(await screen.findByText('Fastigheten hittades inte')).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Visa hyresgäst' })).toBeNull()
  })
})
