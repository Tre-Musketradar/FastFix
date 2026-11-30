import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { propertyApi, type Property } from "./propertyApi";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Namn måste anges")
    .max(100, "Högst 100 tecken"),
  address: z
    .string()
    .trim()
    .min(1, "Adress måste anges")
    .max(255, "Högst 255 tecken"),
});
type Values = z.infer<typeof schema>;

const fieldClass = "w-full rounded-lg border border-slate-300 px-3 py-2";

export function ManagePropertyActions({
  property,
  userId,
}: {
  property: Property;
  userId: number;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const queryClient = useQueryClient();
  const queryKey = ["properties", userId];
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: property.name, address: property.address },
  });

  const update = useMutation({
    mutationFn: (values: Values) => propertyApi.update(property.id, values),
    onSuccess: (updated) => {
      queryClient.setQueryData<Property[]>(queryKey, (old = []) =>
        old.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditing(false);
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
  const remove = useMutation({
    mutationFn: () => propertyApi.remove(property.id),
    onSuccess: () => {
      queryClient.setQueryData<Property[]>(queryKey, (old = []) =>
        old.filter((item) => item.id !== property.id),
      );
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  return (
    <div className="mt-2 flex flex-col gap-3">
      <div className="flex flex-wrap gap-3 text-sm">
        <button
          type="button"
          className="font-semibold text-blue-700 hover:underline"
          onClick={() => {
            reset({ name: property.name, address: property.address });
            update.reset();
            setConfirming(false);
            setEditing(!editing);
          }}
        >
          {editing ? "Avbryt redigering" : "Redigera fastighet"}
        </button>
        <button
          type="button"
          className="font-semibold text-red-700 hover:underline"
          onClick={() => {
            remove.reset();
            setEditing(false);
            setConfirming(!confirming);
          }}
        >
          Ta bort fastighet
        </button>
      </div>

      {editing && (
        <form
          noValidate
          onSubmit={handleSubmit((values) => update.mutate(values))}
          className="flex max-w-lg flex-col gap-3 rounded-lg bg-slate-50 p-4"
        >
          <label className="flex flex-col gap-1 font-medium">
            Nytt namn
            <input className={fieldClass} {...register("name")} />
          </label>
          {errors.name && (
            <p role="alert" className="text-sm text-red-700">
              {errors.name.message}
            </p>
          )}
          <label className="flex flex-col gap-1 font-medium">
            Ny adress
            <input className={fieldClass} {...register("address")} />
          </label>
          {errors.address && (
            <p role="alert" className="text-sm text-red-700">
              {errors.address.message}
            </p>
          )}
          {update.isError && (
            <p role="alert" className="text-sm text-red-700">
              {update.error.message}
            </p>
          )}
          <button
            type="submit"
            disabled={update.isPending}
            className="self-start rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
          >
            {update.isPending ? "Sparar…" : "Spara ändringar"}
          </button>
        </form>
      )}

      {confirming && (
        <div className="flex max-w-lg flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <p>
            Är du säker på att du vill ta bort fastigheten{" "}
            <strong>{property.name}</strong>? Du måste först ta bort dess
            lägenheter. Åtgärden kan inte ångras.
          </p>
          {remove.isError && (
            <p role="alert" className="text-sm text-red-700">
              {remove.error.message}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
              className="rounded-lg bg-red-700 px-3 py-2 font-semibold text-white disabled:opacity-50"
            >
              {remove.isPending ? "Tar bort…" : "Ja, ta bort fastigheten"}
            </button>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => setConfirming(false)}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              Avbryt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
