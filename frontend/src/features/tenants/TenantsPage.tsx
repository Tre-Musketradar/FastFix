import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Fragment, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../../shared/apiClient'
import { useAuth } from '../auth/useAuth'
import {
  availableApartments,
  deleteTenant,
  listTenants,
  updateTenant,
  type TenantListItem,
} from './TenantApi'
import {
  TenantProfileDetails,
  TenantProfileDialog,
} from './TenantProfileDialog'

// #95: förvaltarens tabell över hyresgäster (egna fastigheter och de utan lägenhet).
export function TenantsPage() {
  const { user } = useAuth()
  if (!user || user.role !== 'MANAGER') {
    return <Navigate to="/tickets" replace />
  }
  return <TenantTable userId={user.id} />
}

const apartmentLabel = (tenant: TenantListItem) =>
  tenant.apartmentId === null
    ? 'Ingen lägenhet'
    : `${tenant.propertyName} ${tenant.apartmentNumber}`

// Backend skickar med ett meddelande för 404/409 (t.ex. "E-postadressen används redan.").
const errorText = (error: unknown) =>
  error instanceof ApiError && [400, 404, 409].includes(error.status)
    ? error.message
    : 'Ett fel uppstod. Försök igen.'

function TenantTable({ userId }: { userId: number }) {
  const tenants = useQuery({
    queryKey: ['tenants', 'list', userId],
    queryFn: listTenants,
    retry: false,
  })
  const [shownId, setShownId] = useState<number | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [message, setMessage] = useState('')

  const shown = tenants.data?.find((tenant) => tenant.id === shownId)

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Hyresgäster</h1>
          <p className="mt-1 text-slate-600">
            Hyresgästerna i dina fastigheter och de som inte har någon lägenhet.
            Klicka på en hyresgäst för att se hela profilen.
          </p>
        </div>
        <Link
          to="/tenants/new"
          className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
        >
          Lägg till hyresgäst
        </Link>
      </div>

      {message && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">
          {message}
        </p>
      )}

      {tenants.isPending ? (
        <p className="text-slate-600">Laddar hyresgäster…</p>
      ) : tenants.isError ? (
        <p role="alert" className="text-red-700">
          Kunde inte hämta hyresgästerna.
        </p>
      ) : tenants.data.length === 0 ? (
        <p className="text-slate-600">Det finns inga hyresgäster ännu.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Förnamn
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Efternamn
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Lägenhet
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  <span className="sr-only">Åtgärder</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {tenants.data.map((tenant) => (
                <Fragment key={tenant.id}>
                  <tr
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => setShownId(tenant.id)}
                  >
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        aria-label={`Visa ${tenant.name}`}
                        className="font-semibold text-blue-700 hover:underline"
                        onClick={(event) => {
                          event.stopPropagation()
                          setShownId(tenant.id)
                        }}
                      >
                        {tenant.firstName}
                      </button>
                    </td>
                    <td className="px-3 py-3">{tenant.lastName}</td>
                    <td className="px-3 py-3 text-slate-700">
                      {apartmentLabel(tenant)}
                    </td>
                    <td className="px-3 py-3">
                      <div
                        className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end sm:gap-3"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label={`Ändra ${tenant.name}`}
                          className="font-semibold text-blue-700 hover:underline"
                          onClick={() => {
                            setDeletingId(null)
                            setMessage('')
                            setEditingId(
                              editingId === tenant.id ? null : tenant.id,
                            )
                          }}
                        >
                          Ändra
                        </button>
                        <button
                          type="button"
                          aria-label={`Ta bort ${tenant.name}`}
                          className="font-semibold text-red-700 hover:underline"
                          onClick={() => {
                            setEditingId(null)
                            setMessage('')
                            setDeletingId(
                              deletingId === tenant.id ? null : tenant.id,
                            )
                          }}
                        >
                          Ta bort
                        </button>
                      </div>
                    </td>
                  </tr>
                  {editingId === tenant.id && (
                    <tr>
                      <td colSpan={4} className="bg-slate-50 px-3 py-4">
                        <EditTenantForm
                          tenant={tenant}
                          userId={userId}
                          onDone={(saved) => {
                            setEditingId(null)
                            setMessage(
                              `Uppgifterna för ${saved.name} är sparade.`,
                            )
                          }}
                          onCancel={() => setEditingId(null)}
                        />
                      </td>
                    </tr>
                  )}
                  {deletingId === tenant.id && (
                    <tr>
                      <td colSpan={4} className="bg-red-50 px-3 py-4">
                        <DeleteTenant
                          tenant={tenant}
                          userId={userId}
                          onDone={() => {
                            setDeletingId(null)
                            setMessage(`${tenant.name} är borttagen.`)
                          }}
                          onCancel={() => setDeletingId(null)}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {shown && (
        <TenantProfileDialog
          label={`Hyresgästprofil för ${shown.name}`}
          subtitle={apartmentLabel(shown)}
          onClose={() => setShownId(null)}
        >
          <TenantProfileDetails
            name={`${shown.firstName} ${shown.lastName}`}
            building={shown.propertyName}
            apartment={shown.apartmentNumber}
            phone={shown.phone}
            email={shown.email}
          />
        </TenantProfileDialog>
      )}
    </section>
  )
}

// Samma regler som UpdateTenantRequest i backend.
const editSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'Förnamn måste anges')
    .max(50, 'Förnamnet får vara högst 50 tecken'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Efternamn måste anges')
    .max(50, 'Efternamnet får vara högst 50 tecken'),
  email: z
    .string()
    .trim()
    .min(1, 'E-post är obligatoriskt')
    .email('Ange en giltig e-postadress'),
  phone: z.string().trim().max(40, 'Telefonnumret får vara högst 40 tecken'),
  // '' = ingen lägenhet. Värden i en select är strängar.
  apartmentId: z.string(),
})
type EditValues = z.infer<typeof editSchema>

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900'

function EditTenantForm({
  tenant,
  userId,
  onDone,
  onCancel,
}: {
  tenant: TenantListItem
  userId: number
  onDone: (saved: TenantListItem) => void
  onCancel: () => void
}) {
  const queryClient = useQueryClient()
  const freeKey = ['tenants', 'available-apartments', userId]
  const free = useQuery({
    queryKey: freeKey,
    queryFn: availableApartments,
    retry: false,
  })
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      firstName: tenant.firstName,
      lastName: tenant.lastName,
      email: tenant.email,
      phone: tenant.phone ?? '',
      apartmentId: tenant.apartmentId?.toString() ?? '',
    },
  })
  const save = useMutation({
    mutationFn: (values: EditValues) =>
      updateTenant(tenant.id, {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone || null,
        apartmentId: values.apartmentId ? Number(values.apartmentId) : null,
      }),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({
        queryKey: ['tenants', 'list', userId],
      })
      void queryClient.invalidateQueries({ queryKey: freeKey })
      onDone(saved)
    },
  })

  const id = (field: string) => `tenant-${tenant.id}-${field}`
  const fields = [
    { name: 'firstName', label: 'Förnamn', type: 'text' },
    { name: 'lastName', label: 'Efternamn', type: 'text' },
    { name: 'email', label: 'E-post', type: 'email' },
    { name: 'phone', label: 'Telefonnummer (valfritt)', type: 'tel' },
  ] as const

  return (
    <form
      noValidate
      aria-label={`Ändra ${tenant.name}`}
      onSubmit={handleSubmit((values) => save.mutate(values))}
      className="grid max-w-2xl gap-4 sm:grid-cols-2"
    >
      {fields.map((field) => (
        <div key={field.name} className="flex flex-col gap-1">
          <label htmlFor={id(field.name)} className="text-sm font-medium">
            {field.label}
          </label>
          <input
            id={id(field.name)}
            type={field.type}
            className={inputClass}
            aria-invalid={errors[field.name] ? true : undefined}
            {...register(field.name)}
          />
          {errors[field.name] && (
            <p role="alert" className="text-sm text-red-700">
              {errors[field.name]?.message}
            </p>
          )}
        </div>
      ))}

      <div className="flex flex-col gap-1 sm:col-span-2">
        <label htmlFor={id('apartment')} className="text-sm font-medium">
          Lägenhet
        </label>
        <select
          id={id('apartment')}
          className={inputClass}
          {...register('apartmentId')}
        >
          <option value="">Ingen lägenhet</option>
          {tenant.apartmentId !== null && (
            <option value={tenant.apartmentId}>
              {apartmentLabel(tenant)} (nuvarande)
            </option>
          )}
          {(free.data ?? []).map((apartment) => (
            <option key={apartment.id} value={apartment.id}>
              {apartment.propertyName} {apartment.number}
            </option>
          ))}
        </select>
        <p className="text-sm text-slate-600">
          Du kan flytta hyresgästen till en ledig lägenhet i dina fastigheter.
        </p>
      </div>

      {save.isError && (
        <p role="alert" className="text-sm text-red-700 sm:col-span-2">
          {errorText(save.error)}
        </p>
      )}

      <div className="flex gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={save.isPending}
          className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {save.isPending ? 'Sparar…' : 'Spara ändringar'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
        >
          Avbryt
        </button>
      </div>
    </form>
  )
}

function DeleteTenant({
  tenant,
  userId,
  onDone,
  onCancel,
}: {
  tenant: TenantListItem
  userId: number
  onDone: () => void
  onCancel: () => void
}) {
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: () => deleteTenant(tenant.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['tenants', 'list', userId],
      })
      // Lägenheten blir ledig.
      void queryClient.invalidateQueries({
        queryKey: ['tenants', 'available-apartments', userId],
      })
      onDone()
    },
  })

  return (
    <div className="flex flex-col gap-3">
      <p className="text-red-900">
        Vill du ta bort {tenant.name}? Hyresgästen kan inte längre logga in och
        det går inte att ångra.
      </p>
      {remove.isError && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {errorText(remove.error)}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="button"
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
          className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-50"
        >
          {remove.isPending ? 'Tar bort…' : 'Ja, ta bort hyresgästen'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-4 py-2 font-semibold text-slate-700 hover:bg-white"
        >
          Avbryt
        </button>
      </div>
    </div>
  )
}
