import { apiFetch } from "../../shared/apiClient";

export type Apartment = {
  id: number;
  propertyId: number;
  number: string;
  floor: number | null;
  tenantId: number | null;
};

export type CreateApartmentInput = {
  number: string;
  floor: number | null;
};

export const apartmentApi = {
  list: (propertyId: number) =>
    apiFetch<Apartment[]>(`/api/properties/${propertyId}/apartments`),
  update: (
    propertyId: number,
    apartmentId: number,
    input: CreateApartmentInput,
  ) =>
    apiFetch<Apartment>(
      `/api/properties/${propertyId}/apartments/${apartmentId}`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      },
    ),
  remove: (propertyId: number, apartmentId: number) =>
    apiFetch<void>(`/api/properties/${propertyId}/apartments/${apartmentId}`, {
      method: "DELETE",
    }),
  create: (propertyId: number, input: CreateApartmentInput) =>
    apiFetch<Apartment>(`/api/properties/${propertyId}/apartments`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
