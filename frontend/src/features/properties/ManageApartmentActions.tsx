import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apartmentApi, type Apartment } from "./apartmentApi";

const schema = z.object({
  number: z
    .string()
    .trim()
    .min(1, "Lägenhetsnummer måste anges")
    .max(20, "Högst 20 tecken"),
  floor: z
    .string()
    .refine(
      (value) =>
        value.trim() === "" ||
        (/^-?\d+$/.test(value.trim()) &&
          Number(value) >= -2147483648 &&
          Number(value) <= 2147483647),
      "Våning måste vara ett heltal",
    ),
});
type Values = z.infer<typeof schema>;
const fieldClass = "w-full rounded-lg border border-slate-300 px-3 py-2";

export function ManageApartmentActions({
  apartment,
  userId,
}: {
  apartment: Apartment;
  userId: number;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const queryClient = useQueryClient();
  const queryKey = ["apartments", userId, apartment.propertyId];
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      number: apartment.number,
      floor: apartment.floor?.toString() ?? "",
    },
  });

  const update = useMutation({
    mutationFn: (values: Values) =>
      apartmentApi.update(apartment.propertyId, apartment.id, {
        number: values.number.trim(),
        floor: values.floor.trim() === "" ? null : Number(values.floor),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData<Apartment[]>(queryKey, (old = []) =>
        old.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditing(false);
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
  const remove = useMutation({
    mutationFn: () => apartmentApi.remove(apartment.propertyId, apartment.id),
    onSuccess: () => {
      queryClient.setQueryData<Apartment[]>(queryKey, (old = []) =>
        old.filter((item) => item.id !== apartment.id),
      );
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  return (
    <div className="flex flex-col items-end gap-3">
      <div className="flex flex-wrap gap-3 text-sm">
        <button
          type="button"
          className="font-semibold text-blue-700 hover:underline"
          onClick={() => {
            reset({
              number: apartment.number,
              floor: apartment.floor?.toString() ?? "",
            });
            update.reset();
            setConfirming(false);
            setEditing(!editing);
          }}
        >
          {editing ? "Avbryt redigering" : "Redigera lägenhet"}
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
          Ta bort lägenhet
        </button>
      </div>

      {editing && (
        <form
          noValidate
          onSubmit={handleSubmit((values) => update.mutate(values))}
          className="flex w-full min-w-64 max-w-lg flex-col gap-3 rounded-lg bg-slate-50 p-4"
        >
          <label className="flex flex-col gap-1 font-medium">
            Ändra lägenhetsnummer
            <input className={fieldClass} {...register("number")} />
          </label>
          {errors.number && (
            <p role="alert" className="text-sm text-red-700">
              {errors.number.message}
            </p>
          )}
          <label className="flex flex-col gap-1 font-medium">
            Ändra våning (valfritt)
            <input
              type="number"
              step="1"
              className={fieldClass}
              {...register("floor")}
            />
          </label>
          {errors.floor && (
            <p role="alert" className="text-sm text-red-700">
              {errors.floor.message}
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
            Är du säker på att du vill ta bort lägenhet{" "}
            <strong>{apartment.number}</strong>? Åtgärden kan inte ångras.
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
              {remove.isPending ? "Tar bort…" : "Ja, ta bort lägenheten"}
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
