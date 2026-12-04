import { Navigate, Route, Routes } from 'react-router'
import { LoginPage } from './features/auth/LoginPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { RequireAuth } from './features/auth/RequireAuth'
import { PropertiesPage } from './features/properties/PropertiesPage'
import { ApartmentsPage } from './features/properties/ApartmentsPage'
import { TicketsPage } from './features/tickets/TicketsPage'
import { AddTenant } from './features/tenants/AddTenant'
import { TenantsPage } from './features/tenants/TenantsPage'
import { Layout } from './shared/Layout'
import { CreateTicketPage } from './features/tickets/CreateTicketPage'

// En rad per sida. Sidorna ligger i sin funktions mapp (docs/projektstruktur.md).
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/tickets/new" element={<CreateTicketPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/properties/:propertyId" element={<ApartmentsPage />} />
        <Route path="/tenants" element={<TenantsPage />} />
        <Route path="/tenants/new" element={<AddTenant />} />
      </Route>
      <Route path="*" element={<Navigate to="/tickets" replace />} />
    </Routes>
  )
}
