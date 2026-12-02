import { apiFetch } from '../../shared/apiClient'

export interface CreateTenantRequest {
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  password: string
  apartmentId: number
}

export interface Tenant {
  id: number
  name: string
  email: string
  apartmentId: number
}

// En lägenhet med fastighetens namn och adress (ApartmentSummary i backend).
export interface ApartmentSummary {
  id: number
  propertyName: string
  propertyAddress: string
  number: string
  floor: number | null
}

export const createTenant = (body: CreateTenantRequest) =>
  apiFetch<Tenant>('/api/tenants', {
    method: 'POST',
    body: JSON.stringify(body),
  })

// Lediga lägenheter i förvaltarens fastigheter.
export const availableApartments = () =>
  apiFetch<ApartmentSummary[]>('/api/tenants/available-apartments')

// En rad i förvaltarens tabell över hyresgäster (#95). Lägenhet och fastighet är null utan lägenhet.
export interface TenantListItem {
  id: number
  firstName: string
  lastName: string
  name: string
  email: string
  phone: string | null
  apartmentId: number | null
  apartmentNumber: string | null
  propertyId: number | null
  propertyName: string | null
}

// apartmentId null = ingen lägenhet.
export interface UpdateTenantRequest {
  firstName: string
  lastName: string
  email: string
  phone: string | null
  apartmentId: number | null
}

export const listTenants = () => apiFetch<TenantListItem[]>('/api/tenants')

export const updateTenant = (id: number, body: UpdateTenantRequest) =>
  apiFetch<TenantListItem>(`/api/tenants/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })

export const deleteTenant = (id: number) =>
  apiFetch<void>(`/api/tenants/${id}`, { method: 'DELETE' })

// Den inloggade hyresgästens lägenhet.
export const myApartment = () =>
  apiFetch<ApartmentSummary>('/api/tenants/me/apartment')
