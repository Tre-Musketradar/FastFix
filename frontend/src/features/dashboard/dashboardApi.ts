import { apiFetch } from '../../shared/apiClient'
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../../shared/types'

// Samma fält som ManagerOverviewTicket i backend. Inkluderar även stängda ärenden.
export type ManagerOverviewTicket = {
  id: number
  propertyId: number
  propertyName: string
  apartmentNumber: string
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  description: string
  assignedTechnicianName: string | null
  createdAt: string
}

export const dashboardApi = {
  forManager: () => apiFetch<ManagerOverviewTicket[]>('/api/dashboard/manager'),
}
