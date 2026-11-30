// Låtsas-API för lägenheter. Samma endpoints och begränsningar som backend.
import { http, HttpResponse } from "msw";
import { testUsers, tokenFor } from "../auth/authHandlers";
import { ownsTestProperty } from "./propertyHandlers";
import type { Apartment } from "./apartmentApi";

let apartments: Apartment[] = [];
let nextId = 1;
const openTicketApartments = new Set<number>();
const archivedTicketApartments = new Set<number>();

export function setTestApartmentTicketState(
  apartmentId: number,
  status: "OPEN" | "CLOSED",
) {
  openTicketApartments.delete(apartmentId);
  archivedTicketApartments.delete(apartmentId);
  if (status === "OPEN") openTicketApartments.add(apartmentId);
  if (status === "CLOSED") archivedTicketApartments.add(apartmentId);
}

export function hasTestApartments(propertyId: number) {
  return apartments.some((a) => a.propertyId === propertyId);
}

export function resetApartments(start: Apartment[] = []) {
  apartments = start.map((apartment) => ({ ...apartment }));
  openTicketApartments.clear();
  archivedTicketApartments.clear();
  nextId = Math.max(0, ...start.map((apartment) => apartment.id)) + 1;
}

const managerFrom = (request: Request) =>
  testUsers.find(
    (user) =>
      user.role === "MANAGER" &&
      request.headers.get("Authorization") === `Bearer ${tokenFor(user)}`,
  );

export const apartmentHandlers = [
  http.get("/api/properties/:propertyId/apartments", ({ request, params }) => {
    const manager = managerFrom(request);
    if (!manager) return new HttpResponse(null, { status: 403 });

    const propertyId = Number(params.propertyId);
    if (!ownsTestProperty(propertyId, manager.id)) {
      return new HttpResponse(null, { status: 404 });
    }
    return HttpResponse.json(
      apartments
        .filter((apartment) => apartment.propertyId === propertyId)
        .toReversed(),
    );
  }),

  http.post(
    "/api/properties/:propertyId/apartments",
    async ({ request, params }) => {
      const manager = managerFrom(request);
      if (!manager) return new HttpResponse(null, { status: 403 });

      const propertyId = Number(params.propertyId);
      if (!ownsTestProperty(propertyId, manager.id)) {
        return new HttpResponse(null, { status: 404 });
      }

      const { number, floor } = (await request.json()) as {
        number: string;
        floor: number | null;
      };
      if (
        !number?.trim() ||
        number.trim().length > 20 ||
        (floor !== null &&
          (!Number.isInteger(floor) ||
            floor < -2147483648 ||
            floor > 2147483647))
      ) {
        return new HttpResponse(null, { status: 400 });
      }
      const cleanNumber = number.trim();
      if (
        apartments.some(
          (apartment) =>
            apartment.propertyId === propertyId &&
            apartment.number === cleanNumber,
        )
      ) {
        return HttpResponse.json(
          { message: "Lägenhetsnumret finns redan i fastigheten." },
          { status: 409 },
        );
      }

      const created: Apartment = {
        id: nextId++,
        propertyId,
        number: cleanNumber,
        floor,
        tenantId: null,
      };
      apartments.push(created);
      return HttpResponse.json(created, { status: 201 });
    },
  ),

  http.put(
    "/api/properties/:propertyId/apartments/:apartmentId",
    async ({ request, params }) => {
      const manager = managerFrom(request);
      if (!manager) return new HttpResponse(null, { status: 403 });
      const propertyId = Number(params.propertyId);
      if (!ownsTestProperty(propertyId, manager.id))
        return new HttpResponse(null, { status: 404 });
      const apartment = apartments.find(
        (a) =>
          a.id === Number(params.apartmentId) && a.propertyId === propertyId,
      );
      if (!apartment) return new HttpResponse(null, { status: 404 });
      const { number, floor } = (await request.json()) as {
        number: string;
        floor: number | null;
      };
      if (
        !number?.trim() ||
        number.trim().length > 20 ||
        (floor !== null &&
          (!Number.isInteger(floor) ||
            floor < -2147483648 ||
            floor > 2147483647))
      ) {
        return new HttpResponse(null, { status: 400 });
      }
      const cleanNumber = number.trim();
      if (
        apartments.some(
          (a) =>
            a.id !== apartment.id &&
            a.propertyId === propertyId &&
            a.number === cleanNumber,
        )
      ) {
        return HttpResponse.json(
          { message: "Lägenhetsnumret finns redan i fastigheten." },
          { status: 409 },
        );
      }
      apartment.number = cleanNumber;
      apartment.floor = floor;
      return HttpResponse.json(apartment);
    },
  ),
  http.delete(
    "/api/properties/:propertyId/apartments/:apartmentId",
    ({ request, params }) => {
      const manager = managerFrom(request);
      if (!manager) return new HttpResponse(null, { status: 403 });
      const propertyId = Number(params.propertyId);
      if (!ownsTestProperty(propertyId, manager.id))
        return new HttpResponse(null, { status: 404 });
      const apartmentId = Number(params.apartmentId);
      const index = apartments.findIndex(
        (a) => a.id === apartmentId && a.propertyId === propertyId,
      );
      if (index === -1) return new HttpResponse(null, { status: 404 });
      if (openTicketApartments.has(apartmentId)) {
        return HttpResponse.json(
          { message: "Lägenheten har öppna ärenden och kan inte tas bort." },
          { status: 409 },
        );
      }
      if (archivedTicketApartments.has(apartmentId)) {
        return HttpResponse.json(
          { message: "Lägenheten har ärendehistorik och kan inte tas bort." },
          { status: 409 },
        );
      }
      if (apartments[index].tenantId !== null) {
        return HttpResponse.json(
          {
            message:
              "Lägenheten har en hyresgäst kopplad och kan inte tas bort.",
          },
          { status: 409 },
        );
      }
      apartments.splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    },
  ),
];
