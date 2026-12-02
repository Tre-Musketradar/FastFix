import { apiFetch } from '../../shared/apiClient'
import type {
  Role,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../../shared/types'

// Samma fält som entiteten Ticket i backend.
export type Ticket = {
  id: number
  apartmentId: number
  createdBy: number
  assignedTo: number | null
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  room: string | null
  description: string
  masterKeyAllowed: boolean
  createdAt: string
  closedAt: string | null
}

// Kompakt svar för förvaltarens öppna ärenden (inklusive fastighet och tilldelad tekniker).
export type ManagerOpenTicket = {
  id: number
  propertyId: number
  propertyName: string
  apartmentId: number
  apartmentNumber: string
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  description: string
  assignedTo: number | null
  assignedTechnicianName: string | null
  createdAt: string
}

// Ett ärende i teknikerns lista, samma fält som TechnicianTicketResponse i backend.
export type TechnicianTicket = {
  id: number
  propertyName: string
  propertyAddress: string
  apartmentNumber: string
  floor: number | null
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  description: string
  masterKeyAllowed: boolean
  createdAt: string
}

export type TechnicianOption = {
  id: number
  name: string
}

export type TicketAssignmentResponse = {
  id: number
  assignedTo: number
  assignedTechnicianName: string
  status: TicketStatus
}

export type TicketStatusResponse = {
  id: number
  status: TicketStatus
}

// En rad i status_history, med namn från users.
export type TicketHistoryEntry = {
  id: number
  oldStatus: TicketStatus | null
  newStatus: TicketStatus
  changedById: number
  changedByName: string
  changedAt: string
}

// Ärendet som hyresgästen ser, samma fält som TenantTicketResponse i backend.
export type TenantTicket = {
  id: number
  apartmentId: number
  category: TicketCategory
  room: string | null
  description: string
  masterKeyAllowed: boolean
  priority: TicketPriority
  status: TicketStatus
  createdAt: string
  closedAt: string | null
}

// Indata för POST /api/tickets. Lägenheten och prioriteten sätts av backend.
export type CreateTicketInput = {
  category: TicketCategory
  room: string
  description: string
  masterKeyAllowed: boolean
}


// En kommentar på ett ärende (story 14), samma fält som TicketComment i backend.
export type TicketComment = {
  id: number
  authorId: number
  authorName: string
  authorRole: Role
  body: string
  createdAt: string
}

export const ticketApi = {
  history: (ticketId: number) =>
    apiFetch<TicketHistoryEntry[]>(`/api/tickets/${ticketId}/history`),
  comments: (ticketId: number) =>
    apiFetch<TicketComment[]>(`/api/tickets/${ticketId}/comments`),
  addComment: (ticketId: number, body: string) =>
    apiFetch<TicketComment>(`/api/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),
  mine: () => apiFetch<Ticket[]>('/api/tickets/mine'),
  openForManager: () => apiFetch<ManagerOpenTicket[]>('/api/tickets/open'),
  assigned: () => apiFetch<TechnicianTicket[]>('/api/tickets/assigned'),
  technicians: () => apiFetch<TechnicianOption[]>('/api/tickets/technicians'),
  assignTechnician: (ticketId: number, technicianId: number) =>
    apiFetch<TicketAssignmentResponse>(`/api/tickets/${ticketId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ technicianId }),
    }),
  changeStatus: (ticketId: number, status: TicketStatus) =>
    apiFetch<TicketStatusResponse>(`/api/tickets/${ticketId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  close: (ticketId: number) =>
    apiFetch<TicketStatusResponse>(`/api/tickets/${ticketId}/close`, {
      method: 'PATCH',
    }),
    create: (data: CreateTicketInput) =>
    apiFetch<TenantTicket>('/api/tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
}
