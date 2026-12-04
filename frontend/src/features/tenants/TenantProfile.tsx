import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { tenantProfileApi } from './tenantProfileApi'
import {
  TenantProfileDetails,
  TenantProfileDialog,
} from './TenantProfileDialog'

/** Öppnas från en lägenhet, utan att exponera personuppgifter i listans svar. */
export function TenantProfile({
  propertyId,
  apartmentId,
  apartmentNumber,
  userId,
}: {
  propertyId: number
  apartmentId: number
  apartmentNumber: string
  userId: number
}) {
  const [open, setOpen] = useState(false)
  const profile = useQuery({
    queryKey: ['tenant-profile', userId, propertyId, apartmentId],
    queryFn: () => tenantProfileApi.get(propertyId, apartmentId),
    enabled: open,
    retry: false,
  })

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-semibold text-blue-700 hover:underline"
      >
        Visa hyresgäst
      </button>
      {open && (
        <TenantProfileDialog
          label={`Hyresgästprofil för lägenhet ${apartmentNumber}`}
          subtitle={`Lägenhet ${apartmentNumber}`}
          onClose={() => setOpen(false)}
        >
          {profile.isPending ? (
            <p className="mt-5 text-slate-600">Laddar hyresgästprofil…</p>
          ) : profile.isError ? (
            <p role="alert" className="mt-5 text-red-700">
              Kunde inte hämta hyresgästprofilen.
            </p>
          ) : (
            <TenantProfileDetails
              name={profile.data.name}
              phone={profile.data.phone}
              email={profile.data.email}
            />
          )}
        </TenantProfileDialog>
      )}
    </>
  )
}
