// MSW för #93: hämtar endast profilen för aktuell lägenhet och rätt förvaltare.
import { http, HttpResponse } from 'msw'
import { testUsers, tokenFor } from '../auth/authHandlers'
import { ownsTestProperty } from '../properties/propertyHandlers'
import type { TenantProfile } from './tenantProfileApi'

let profiles: TenantProfile[] = []

export function resetTenantProfiles(list: TenantProfile[] = []) {
  profiles = list.map((profile) => ({ ...profile }))
}

export const tenantProfileHandlers = [
  http.get(
    '/api/properties/:propertyId/apartments/:apartmentId/tenant-profile',
    ({ request, params }) => {
      const manager = testUsers.find(
        (user) =>
          user.role === 'MANAGER' &&
          request.headers.get('Authorization') === `Bearer ${tokenFor(user)}`,
      )
      if (!manager) return new HttpResponse(null, { status: 403 })
      if (!ownsTestProperty(Number(params.propertyId), manager.id)) {
        return new HttpResponse(null, { status: 404 })
      }
      const profile = profiles.find(
        (profile) => profile.apartmentId === Number(params.apartmentId),
      )
      return profile
        ? HttpResponse.json(profile)
        : HttpResponse.json(
            { message: 'Lägenheten har ingen registrerad hyresgäst.' },
            { status: 404 },
          )
    },
  ),
]
