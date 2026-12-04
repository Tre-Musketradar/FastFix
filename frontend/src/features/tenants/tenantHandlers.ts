// Låtsas-API (msw) för hyresgäster, samma kontrakt som TenantController. Används i testerna.
import { http, HttpResponse } from 'msw'
import { testUsers, tokenFor } from '../auth/authHandlers'
import type {
  ApartmentSummary,
  CreateTenantRequest,
  TenantListItem,
  UpdateTenantRequest,
} from './TenantApi'

let available: ApartmentSummary[] = []
let tenantApartment: ApartmentSummary | null = null
const takenEmails = new Set<string>()
let nextId = 100

/** Lediga lägenheter för förvaltaren och den inloggade hyresgästens lägenhet. */
export function resetTenants(
  start: ApartmentSummary[] = [],
  ownApartment: ApartmentSummary | null = null,
) {
  available = start.map((apartment) => ({ ...apartment }))
  tenantApartment = ownApartment
  takenEmails.clear()
  testUsers.forEach((user) => takenEmails.add(user.email))
}

let tenantList: TenantListItem[] = []
let withHistory = new Set<number>()

/**
 * #95: förvaltarens tabell. `history` = hyresgäster med ärenden eller kommentarer
 * (kan inte tas bort). Lediga lägenheter att flytta till kommer från resetTenants.
 */
export function resetTenantList(
  list: TenantListItem[] = [],
  history: number[] = [],
) {
  tenantList = list.map((tenant) => ({ ...tenant }))
  withHistory = new Set(history)
}

const notFound = (message: string) =>
  HttpResponse.json({ message }, { status: 404 })
const conflict = (message: string) =>
  HttpResponse.json({ message }, { status: 409 })

const userFrom = (request: Request, role: string) =>
  testUsers.find(
    (u) =>
      u.role === role &&
      request.headers.get('Authorization') === `Bearer ${tokenFor(u)}`,
  )

export const tenantHandlers = [
  http.get('/api/tenants/available-apartments', ({ request }) => {
    if (!userFrom(request, 'MANAGER')) {
      return new HttpResponse(null, { status: 403 })
    }
    return HttpResponse.json(available)
  }),

  http.post('/api/tenants', async ({ request }) => {
    if (!userFrom(request, 'MANAGER')) {
      return new HttpResponse(null, { status: 403 })
    }
    const body = (await request.json()) as CreateTenantRequest
    const email = body.email.trim().toLowerCase()
    if (takenEmails.has(email)) {
      return HttpResponse.json(
        { message: 'E-postadressen används redan.' },
        { status: 409 },
      )
    }
    const apartment = available.find((a) => a.id === body.apartmentId)
    if (!apartment) {
      return HttpResponse.json(
        { message: 'Lägenheten har redan en hyresgäst.' },
        { status: 409 },
      )
    }
    takenEmails.add(email)
    available = available.filter((a) => a.id !== apartment.id)
    return HttpResponse.json(
      {
        id: nextId++,
        name: `${body.firstName} ${body.lastName}`,
        email,
        apartmentId: apartment.id,
      },
      { status: 201 },
    )
  }),

  http.get('/api/tenants/me/apartment', ({ request }) => {
    if (!userFrom(request, 'TENANT')) {
      return new HttpResponse(null, { status: 403 })
    }
    if (!tenantApartment) {
      return HttpResponse.json(
        { message: 'Du är inte kopplad till någon lägenhet.' },
        { status: 404 },
      )
    }
    return HttpResponse.json(tenantApartment)
  }),

  http.get('/api/tenants', ({ request }) => {
    if (!userFrom(request, 'MANAGER')) {
      return new HttpResponse(null, { status: 403 })
    }
    return HttpResponse.json(tenantList)
  }),

  http.put('/api/tenants/:id', async ({ request, params }) => {
    if (!userFrom(request, 'MANAGER')) {
      return new HttpResponse(null, { status: 403 })
    }
    const tenant = tenantList.find((t) => t.id === Number(params.id))
    if (!tenant) return notFound('Hyresgästen hittades inte.')
    const body = (await request.json()) as UpdateTenantRequest
    const email = body.email.trim().toLowerCase()
    if (tenantList.some((t) => t.id !== tenant.id && t.email === email)) {
      return conflict('E-postadressen används redan.')
    }

    if (body.apartmentId !== tenant.apartmentId) {
      const target =
        body.apartmentId === null
          ? null
          : available.find((a) => a.id === body.apartmentId)
      if (body.apartmentId !== null && !target) {
        return conflict('Lägenheten har redan en hyresgäst.')
      }
      // Den gamla lägenheten blir ledig.
      if (tenant.apartmentId !== null) {
        available.push({
          id: tenant.apartmentId,
          propertyName: tenant.propertyName ?? '',
          propertyAddress: '',
          number: tenant.apartmentNumber ?? '',
          floor: null,
        })
      }
      available = available.filter((a) => a.id !== target?.id)
      tenant.apartmentId = target?.id ?? null
      tenant.apartmentNumber = target?.number ?? null
      tenant.propertyName = target?.propertyName ?? null
      tenant.propertyId = target ? tenant.propertyId : null
    }

    tenant.firstName = body.firstName.trim()
    tenant.lastName = body.lastName.trim()
    tenant.name = `${tenant.firstName} ${tenant.lastName}`
    tenant.email = email
    tenant.phone = body.phone?.trim() || null
    return HttpResponse.json(tenant)
  }),

  http.delete('/api/tenants/:id', ({ request, params }) => {
    if (!userFrom(request, 'MANAGER')) {
      return new HttpResponse(null, { status: 403 })
    }
    const tenant = tenantList.find((t) => t.id === Number(params.id))
    if (!tenant) return notFound('Hyresgästen hittades inte.')
    if (withHistory.has(tenant.id)) {
      return conflict(
        'Hyresgästen har ärenden eller kommentarer och kan inte tas bort.',
      )
    }
    tenantList = tenantList.filter((t) => t.id !== tenant.id)
    return new HttpResponse(null, { status: 204 })
  }),
]
