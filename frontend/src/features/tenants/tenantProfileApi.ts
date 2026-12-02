import { apiFetch } from '../../shared/apiClient'

export type TenantProfile = {
  apartmentId: number
  tenantId: number
  name: string
  phone: string | null
  email: string | null
}

export const tenantProfileApi = {
  get: (propertyId: number, apartmentId: number) =>
    apiFetch<TenantProfile>(
      `/api/properties/${propertyId}/apartments/${apartmentId}/tenant-profile`,
    ),
}
