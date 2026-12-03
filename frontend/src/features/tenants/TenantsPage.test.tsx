import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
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
import { resetTickets, ticketHandlers } from '../tickets/ticketHandlers'
import type { ApartmentSummary, TenantListItem } from './TenantApi'
import { resetTenantList, resetTenants, tenantHandlers } from './tenantHandlers'

const server = setupServer(
  ...authHandlers,
  ...pingHandlers,
  ...ticketHandlers,
  ...tenantHandlers,
)

const anna: TenantListItem = {
  id: 6,
  firstName: 'Anna',
  lastName: 'Karlsson',
  name: 'Anna Karlsson',
  email: 'anna@example.com',
  phone: '070-123 45 67',
  apartmentId: 1,
  apartmentNumber: '1001',
  propertyId: 1,
  propertyName: 'Solrosen',
}
const nils: TenantListItem = {
  id: 16,
  firstName: 'Nils',
  lastName: 'Holm',
  name: 'Nils Holm',
  email: 'nils@example.com',
  phone: null,
  apartmentId: null,
  apartmentNumber: null,
  propertyId: null,
  propertyName: null,
}
const free: ApartmentSummary[] = [
  {
    id: 4,
    propertyName: 'Solrosen',
    propertyAddress: 'Solrosvägen 12',
    number: '1102',
    floor: 1,
  },
]

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  resetTickets()
  resetTenants(free)
  // Anna har ärenden och kan inte tas bort.
  resetTenantList([anna, nils], [anna.id])
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
})
afterAll(() => server.close())

function renderAs(role: string, path = '/tenants') {
  const user = testUsers.find((candidate) => candidate.role === role)!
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

/** Raden för en hyresgäst, när tabellen har laddats. */
async function row(name: string) {
  const button = await screen.findByRole('button', { name: `Visa ${name}` })
  return button.closest('tr') as HTMLElement
}

describe('Hyresgäster (#95)', () => {
  it('visar förnamn, efternamn och lägenhet i egna kolumner', async () => {
    renderAs('MANAGER')
    const headers = (await screen.findAllByRole('columnheader')).map(
      (header) => header.textContent,
    )
    expect(headers.slice(0, 3)).toEqual(['Förnamn', 'Efternamn', 'Lägenhet'])

    const annaCells = within(await row('Anna Karlsson')).getAllByRole('cell')
    expect(annaCells[0].textContent).toBe('Anna')
    expect(annaCells[1].textContent).toBe('Karlsson')
    expect(annaCells[2].textContent).toBe('Solrosen 1001')
    expect(
      within(await row('Nils Holm')).getByText('Ingen lägenhet'),
    ).toBeTruthy()
  })

  it('menyn Hyresgäster leder till tabellen och knappen till formuläret', async () => {
    renderAs('MANAGER', '/tickets')
    const menu = await screen.findByRole('navigation', { name: 'Huvudmeny' })
    fireEvent.click(within(menu).getByRole('link', { name: 'Hyresgäster' }))
    expect(
      await screen.findByRole('heading', { name: 'Hyresgäster' }),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Lägg till hyresgäst' }))
    expect(
      await screen.findByRole('heading', { name: 'Lägg till hyresgäst' }),
    ).toBeTruthy()
  })

  it('klick på en hyresgäst visar profilen med byggnad och lägenhet', async () => {
    renderAs('MANAGER')
    fireEvent.click(await row('Anna Karlsson'))
    const dialog = await screen.findByRole('dialog', {
      name: 'Hyresgästprofil för Anna Karlsson',
    })
    const value = (label: string) =>
      within(dialog).getByText(label).nextElementSibling?.textContent
    expect(value('Fullständigt namn')).toBe('Anna Karlsson')
    expect(value('Byggnad')).toBe('Solrosen')
    expect(value('Lägenhet')).toBe('1001')
    expect(value('Telefonnummer')).toBe('070-123 45 67')
    expect(value('E-postadress')).toBe('anna@example.com')

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('profilen visar Ej angivet och Ingen lägenhet när uppgifter saknas', async () => {
    renderAs('MANAGER')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Visa Nils Holm' }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getAllByText('Ingen lägenhet').length,
    ).toBeGreaterThan(0)
    expect(within(dialog).getByText('Ej angivet')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Stäng' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('förvaltaren ändrar namn och telefon', async () => {
    renderAs('MANAGER')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Ändra Anna Karlsson' }),
    )
    const form = screen.getByRole('form', { name: 'Ändra Anna Karlsson' })
    fireEvent.change(within(form).getByLabelText('Förnamn'), {
      target: { value: 'Anna Maria' },
    })
    fireEvent.change(within(form).getByLabelText('Telefonnummer (valfritt)'), {
      target: { value: '070-999 99 99' },
    })
    fireEvent.click(
      within(form).getByRole('button', { name: 'Spara ändringar' }),
    )

    expect((await screen.findByRole('status')).textContent).toBe(
      'Uppgifterna för Anna Maria Karlsson är sparade.',
    )
    const cells = within(await row('Anna Maria Karlsson')).getAllByRole('cell')
    expect(cells[0].textContent).toBe('Anna Maria')
  })

  it('förvaltaren flyttar en hyresgäst till en ledig lägenhet', async () => {
    renderAs('MANAGER')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Ändra Nils Holm' }),
    )
    const form = screen.getByRole('form', { name: 'Ändra Nils Holm' })
    const select = within(form).getByLabelText('Lägenhet')
    await waitFor(() =>
      expect(within(select).getAllByRole('option')).toHaveLength(2),
    )
    fireEvent.change(select, { target: { value: '4' } })
    fireEvent.click(
      within(form).getByRole('button', { name: 'Spara ändringar' }),
    )

    await screen.findByRole('status')
    await waitFor(async () =>
      expect(
        within(await row('Nils Holm')).getAllByRole('cell')[2].textContent,
      ).toBe('Solrosen 1102'),
    )
  })

  it('tomt förnamn skickas inte', async () => {
    renderAs('MANAGER')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Ändra Anna Karlsson' }),
    )
    const form = screen.getByRole('form', { name: 'Ändra Anna Karlsson' })
    fireEvent.change(within(form).getByLabelText('Förnamn'), {
      target: { value: '  ' },
    })
    fireEvent.click(
      within(form).getByRole('button', { name: 'Spara ändringar' }),
    )
    expect(await within(form).findByText('Förnamn måste anges')).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('tar bort en hyresgäst efter bekräftelse, Avbryt behåller', async () => {
    renderAs('MANAGER')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Ta bort Nils Holm' }),
    )
    expect(screen.getByText(/Vill du ta bort Nils Holm\?/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Avbryt' }))
    expect(screen.queryByText(/Vill du ta bort/)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Ta bort Nils Holm' }))
    fireEvent.click(
      screen.getByRole('button', { name: 'Ja, ta bort hyresgästen' }),
    )
    expect((await screen.findByRole('status')).textContent).toBe(
      'Nils Holm är borttagen.',
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Visa Nils Holm' }),
      ).toBeNull(),
    )
  })

  it('en hyresgäst med ärenden kan inte tas bort', async () => {
    renderAs('MANAGER')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Ta bort Anna Karlsson' }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Ja, ta bort hyresgästen' }),
    )
    expect(
      await screen.findByText(
        'Hyresgästen har ärenden eller kommentarer och kan inte tas bort.',
      ),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Visa Anna Karlsson' }),
    ).toBeTruthy()
  })

  it('hyresgäst och tekniker skickas till sin startsida', async () => {
    renderAs('TENANT')
    expect(
      await screen.findByRole('heading', { name: 'Mina ärenden' }),
    ).toBeTruthy()
    cleanup()
    localStorage.clear()
    renderAs('TECHNICIAN')
    expect(
      await screen.findByRole('heading', { name: 'Mina uppdrag' }),
    ).toBeTruthy()
  })
})
