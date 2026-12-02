import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { tenantProfileApi } from './tenantProfileApi'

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
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={`Hyresgästprofil för lägenhet ${apartmentNumber}`}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">Hyresgästprofil</h2>
                <p className="text-sm text-slate-600">
                  Lägenhet {apartmentNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Stäng
              </button>
            </div>
            {profile.isPending ? (
              <p className="mt-5 text-slate-600">Laddar hyresgästprofil…</p>
            ) : profile.isError ? (
              <p role="alert" className="mt-5 text-red-700">
                Kunde inte hämta hyresgästprofilen.
              </p>
            ) : (
              <dl className="mt-5 grid gap-4">
                <div>
                  <dt className="text-sm text-slate-600">Fullständigt namn</dt>
                  <dd className="font-medium">
                    {profile.data.name || 'Ej angivet'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-600">Telefonnummer</dt>
                  <dd className="font-medium">
                    {profile.data.phone?.trim() || 'Ej angivet'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-600">E-postadress</dt>
                  <dd className="font-medium">
                    {profile.data.email?.trim() || 'Ej angivet'}
                  </dd>
                </div>
              </dl>
            )}
          </section>
        </div>
      )}
    </>
  )
}
