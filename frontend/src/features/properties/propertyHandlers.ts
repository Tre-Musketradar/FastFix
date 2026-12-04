// Låtsas-API (msw) för fastigheter, samma kontrakt som PropertyController. Används i testerna.
import { http, HttpResponse } from 'msw'
import { testUsers, tokenFor } from '../auth/authHandlers'
import type { Property } from './propertyApi'
import { hasTestApartments } from './apartmentHandlers'

let properties: Property[] = []
let nextId = 1

/** Töm listan mellan testerna. */
export function resetProperties(start: Property[] = []) {
  // Kopior, så att en ändring i ett test inte ändrar testets data.
  properties = start.map((property) => ({ ...property }))
  nextId = properties.length + 1
}

const managerFrom = (request: Request) =>
  testUsers.find(
    (u) =>
      u.role === 'MANAGER' &&
      request.headers.get('Authorization') === `Bearer ${tokenFor(u)}`,
  )

export const propertyHandlers = [
  http.get('/api/properties', ({ request }) => {
    const manager = managerFrom(request)
    if (!manager) return new HttpResponse(null, { status: 403 })
    return HttpResponse.json(
      properties.filter((p) => p.ownerId === manager.id).toReversed(),
    )
  }),

  http.post('/api/properties', async ({ request }) => {
    const manager = managerFrom(request)
    if (!manager) return new HttpResponse(null, { status: 403 })
    const { name, address } = (await request.json()) as {
      name: string
      address: string
    }
    if (!name?.trim() || !address?.trim()) {
      return new HttpResponse(null, { status: 400 })
    }
    const created = { id: nextId++, name, address, ownerId: manager.id }
    properties.push(created)
    return HttpResponse.json(created, { status: 201 })
  }),

  http.put('/api/properties/:propertyId', async ({ request, params }) => {
    const manager = managerFrom(request)
    if (!manager) return new HttpResponse(null, { status: 403 })
    const property = properties.find(
      (p) => p.id === Number(params.propertyId) && p.ownerId === manager.id,
    )
    if (!property) return new HttpResponse(null, { status: 404 })
    const { name, address } = (await request.json()) as {
      name: string
      address: string
    }
    if (
      !name?.trim() ||
      !address?.trim() ||
      name.trim().length > 100 ||
      address.trim().length > 255
    ) {
      return new HttpResponse(null, { status: 400 })
    }
    property.name = name.trim()
    property.address = address.trim()
    return HttpResponse.json(property)
  }),
  http.delete('/api/properties/:propertyId', ({ request, params }) => {
    const manager = managerFrom(request)
    if (!manager) return new HttpResponse(null, { status: 403 })
    const propertyId = Number(params.propertyId)
    const index = properties.findIndex(
      (p) => p.id === propertyId && p.ownerId === manager.id,
    )
    if (index === -1) return new HttpResponse(null, { status: 404 })
    if (hasTestApartments(propertyId)) {
      return HttpResponse.json(
        {
          message:
            'Ta först bort fastighetens lägenheter innan du tar bort fastigheten.',
        },
        { status: 409 },
      )
    }
    properties.splice(index, 1)
    return new HttpResponse(null, { status: 204 })
  }),
]

/** Testhjälp: lägenhetstesterna kontrollerar samma ägare som fastighets-API:t. */
export function ownsTestProperty(propertyId: number, managerId: number) {
  return properties.some(
    (property) => property.id === propertyId && property.ownerId === managerId,
  )
}
