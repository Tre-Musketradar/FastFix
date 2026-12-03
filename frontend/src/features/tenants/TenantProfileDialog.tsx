import { useEffect, type ReactNode } from 'react'

/**
 * Fönstret med hyresgästens profil. Används från lägenhetssidan (#93, TenantProfile)
 * och från tabellen över alla hyresgäster (#95, TenantsPage).
 */
export function TenantProfileDialog({
  label,
  subtitle,
  onClose,
  children,
}: {
  label: string
  subtitle: string
  onClose: () => void
  children: ReactNode
}) {
  // Escape stänger, som en vanlig dialog
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Hyresgästprofil</h2>
            <p className="text-sm text-slate-600">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Stäng
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

/** Uppgifterna i profilen. Saknas en uppgift står det "Ej angivet". */
export function TenantProfileDetails({
  name,
  phone,
  email,
  building,
  apartment,
}: {
  name: string
  phone: string | null
  email: string | null
  // Visas bara när de skickas med (tabellen över hyresgäster, #95).
  building?: string | null
  apartment?: string | null
}) {
  const orMissing = (value: string | null | undefined) =>
    value?.trim() || 'Ej angivet'

  return (
    <dl className="mt-5 grid gap-4">
      <Row label="Fullständigt namn" value={orMissing(name)} />
      {building !== undefined && (
        <Row label="Byggnad" value={building ?? 'Ingen lägenhet'} />
      )}
      {apartment !== undefined && (
        <Row label="Lägenhet" value={apartment ?? 'Ingen lägenhet'} />
      )}
      <Row label="Telefonnummer" value={orMissing(phone)} />
      <Row label="E-postadress" value={orMissing(email)} />
    </dl>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}
