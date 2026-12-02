import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { Role } from '../../shared/types'
import { useAuth } from '../auth/useAuth'
import { ticketApi, type TicketComment } from './ticketApi'
import { formatDateTime } from './ticketLabels'

const roleLabels: Record<Role, string> = {
  TENANT: 'hyresgäst',
  TECHNICIAN: 'tekniker',
  MANAGER: 'förvaltare',
}

// Samma regler som CreateCommentRequest i backend.
const schema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Kommentaren får inte vara tom')
    .max(2000, 'Kommentaren får vara högst 2000 tecken'),
})

type CommentForm = z.infer<typeof schema>

/** Kommentarer på ett ärende (story 14): hyresgästen, teknikern och förvaltaren. */
export function TicketComments({ ticketId }: { ticketId: number }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const queryKey = ['tickets', 'comments', ticketId]

  const comments = useQuery({
    queryKey,
    queryFn: () => ticketApi.comments(ticketId),
    retry: false,
    // Hämta nya kommentarer från de andra när vyn öppnas igen.
    refetchOnMount: 'always',
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CommentForm>({ resolver: zodResolver(schema) })

  const send = useMutation({
    mutationFn: (values: CommentForm) =>
      ticketApi.addComment(ticketId, values.body),
    onSuccess: (comment) => {
      // Den nya kommentaren hamnar sist (äldst först).
      queryClient.setQueryData<TicketComment[]>(queryKey, (old) => [
        ...(old ?? []),
        comment,
      ])
      reset({ body: '' })
    },
  })

  const textareaId = `comment-${ticketId}`

  return (
    <section
      aria-label={`Kommentarer för ärende #${ticketId}`}
      className="mt-6"
    >
      <h3 className="text-base font-semibold">Kommentarer</h3>

      {comments.isPending ? (
        <p className="mt-2 text-sm text-slate-600">Laddar kommentarer…</p>
      ) : comments.isError ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          Kunde inte hämta kommentarerna.
        </p>
      ) : comments.data.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">Inga kommentarer ännu.</p>
      ) : (
        <ol className="mt-3 flex flex-col gap-3">
          {comments.data.map((comment) => {
            const own = comment.authorId === user?.id
            return (
              <li
                key={comment.id}
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
                  own
                    ? 'self-end bg-blue-50 text-blue-950'
                    : 'self-start bg-slate-100 text-slate-900'
                }`}
              >
                <p className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    {own
                      ? 'Du'
                      : `${comment.authorName}, ${roleLabels[comment.authorRole]}`}
                  </span>{' '}
                  · {formatDateTime(comment.createdAt)}
                </p>
                <p className="mt-1 whitespace-pre-line">{comment.body}</p>
              </li>
            )
          })}
        </ol>
      )}

      <form
        onSubmit={handleSubmit((values) => send.mutate(values))}
        noValidate
        className="mt-4 flex flex-col gap-2"
      >
        <label htmlFor={textareaId} className="text-sm font-medium">
          Ny kommentar
        </label>
        <textarea
          id={textareaId}
          rows={3}
          maxLength={2000}
          aria-invalid={errors.body ? true : undefined}
          {...register('body')}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        {errors.body && (
          <p role="alert" className="text-sm text-red-700">
            {errors.body.message}
          </p>
        )}
        {send.isError && (
          <p role="alert" className="text-sm text-red-700">
            Kunde inte skicka kommentaren. Försök igen.
          </p>
        )}
        <button
          type="submit"
          disabled={send.isPending}
          className="self-start rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {send.isPending ? 'Skickar…' : 'Skicka kommentar'}
        </button>
      </form>
    </section>
  )
}
