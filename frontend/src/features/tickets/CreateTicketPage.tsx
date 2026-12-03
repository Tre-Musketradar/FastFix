import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Navigate, useNavigate } from 'react-router'
import { z } from 'zod'
import { ticketApi } from './ticketApi'
import { categoryLabels } from './ticketLabels'
import { useAuth } from '../auth/useAuth'
import type { TicketCategory } from '../../shared/types'

const schema = z.object({
  category: z.enum(
    [
      'PLUMBING',
      'ELECTRICAL',
      'VENTILATION',
      'APPLIANCES',
      'LOCKS_DOORS',
      'OTHER',
    ],
    { error: 'Välj en kategori' },
  ),
  room: z.string().trim().min(1, 'Ange rum').max(50, 'Högst 50 tecken'),
  description: z.string().trim().min(1, 'Beskriv felet'),
  masterKeyAllowed: z.enum(['yes', 'no'], {
    error: 'Välj om huvudnyckel får användas',
  }),
})

type FormValues = z.infer<typeof schema>

export function CreateTicketPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const createTicket = useMutation({
    mutationFn: (values: FormValues) =>
      ticketApi.create({
        // hämtar metoden från api:et
        category: values.category as TicketCategory,
        room: values.room,
        description: values.description,
        masterKeyAllowed: values.masterKeyAllowed === 'yes',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tickets', 'mine'] })
      navigate('/tickets')
    },
  })

  // Hooks måste anropas före detta villkor.
  if (user?.role !== 'TENANT') {
    return <Navigate to="/tickets" replace />
  }

  return (
    <form
      onSubmit={handleSubmit((values) => createTicket.mutate(values))}
      noValidate
      className="mx-auto flex w-full max-w-md flex-col gap-5 rounded-xl bg-white p-6 shadow"
    >
      <h1 className="text-xl font-semibold text-gray-900">Ny felanmälan</h1>

      <div className="flex flex-col gap-1">
        <label htmlFor="category" className="text-sm font-medium text-gray-700">
          Kategori
        </label>
        <select
          id="category"
          defaultValue=""
          {...register('category')}
          className="rounded-md border border-gray-300 px-3 py-2"
        >
          <option value="" disabled>
            Välj kategori
          </option>
          {(Object.entries(categoryLabels) as [TicketCategory, string][]).map(
            ([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ),
          )}
        </select>
        {errors.category && (
          <p role="alert" className="text-sm text-red-600">
            {errors.category.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="room" className="text-sm font-medium text-gray-700">
          Rum
        </label>
        <input
          id="room"
          type="text"
          maxLength={50}
          {...register('room')}
          className="rounded-md border border-gray-300 px-3 py-2"
        />
        {errors.room && (
          <p role="alert" className="text-sm text-red-600">
            {errors.room.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="description"
          className="text-sm font-medium text-gray-700"
        >
          Beskrivning
        </label>
        <textarea
          id="description"
          rows={4}
          {...register('description')}
          className="rounded-md border border-gray-300 px-3 py-2"
        />
        {errors.description && (
          <p role="alert" className="text-sm text-red-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-gray-700">
          Får huvudnyckel användas?
        </legend>
        <label className="flex items-center gap-2">
          <input type="radio" value="yes" {...register('masterKeyAllowed')} />
          Ja
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" value="no" {...register('masterKeyAllowed')} />
          Nej
        </label>
        {errors.masterKeyAllowed && (
          <p role="alert" className="text-sm text-red-600">
            {errors.masterKeyAllowed.message}
          </p>
        )}
      </fieldset>

      {createTicket.isError && (
        <p role="alert" className="text-sm text-red-600">
          Kunde inte skicka felanmälan.
        </p>
      )}

      <button
        type="submit"
        disabled={createTicket.isPending}
        className="rounded-md bg-[#0052CC] px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {createTicket.isPending ? 'Skickar…' : 'Skicka felanmälan'}
      </button>
    </form>
  )
}
