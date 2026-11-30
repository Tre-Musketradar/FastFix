import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { setupServer } from "msw/node";
import { MemoryRouter } from "react-router";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import App from "../../App";
import { tokenStorage } from "../../shared/apiClient";
import { AuthProvider } from "../auth/AuthProvider";
import { authHandlers, testUsers, tokenFor } from "../auth/authHandlers";
import { pingHandlers } from "../ping/pingHandlers";
import { ticketHandlers } from "../tickets/ticketHandlers";
import {
  apartmentHandlers,
  resetApartments,
  setTestApartmentTicketState,
} from "./apartmentHandlers";
import { propertyHandlers, resetProperties } from "./propertyHandlers";

const manager = testUsers.find((u) => u.role === "MANAGER")!;
const existing = {
  id: 1,
  name: "Solrosen",
  address: "Solrosvägen 1",
  ownerId: manager.id,
};
const existingApartment = {
  id: 11,
  propertyId: 1,
  number: "1001",
  floor: 1,
  tenantId: null,
};
const server = setupServer(
  ...authHandlers,
  ...pingHandlers,
  ...ticketHandlers,
  ...propertyHandlers,
  ...apartmentHandlers,
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => {
  resetProperties([existing]);
  resetApartments();
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

function renderAs(role = "MANAGER", path = "/properties") {
  const user = testUsers.find((u) => u.role === role)!;
  tokenStorage.set(tokenFor(user));
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function openPropertyEditor() {
  fireEvent.click(
    await screen.findByRole("button", { name: "Redigera fastighet" }),
  );
}
async function openApartmentEditor() {
  fireEvent.click(
    await screen.findByRole("button", { name: "Redigera lägenhet" }),
  );
}

describe("Issue #26 – ändra och ta bort", () => {
  it("ändrar namn och adress på en fastighet direkt i listan", async () => {
    renderAs();
    await openPropertyEditor();
    fireEvent.change(screen.getByLabelText("Nytt namn"), {
      target: { value: "Björken" },
    });
    fireEvent.change(screen.getByLabelText("Ny adress"), {
      target: { value: "Björkgatan 2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Spara ändringar" }));
    expect(await screen.findByRole("link", { name: "Björken" })).toBeDefined();
    expect(screen.getByText("Björkgatan 2")).toBeDefined();
  });

  it("tillåter inte att fastighetens namn är tomt", async () => {
    renderAs();
    await openPropertyEditor();
    fireEvent.change(screen.getByLabelText("Nytt namn"), {
      target: { value: "  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Spara ändringar" }));
    expect(await screen.findByText("Namn måste anges")).toBeDefined();
    expect(screen.getByRole("link", { name: "Solrosen" })).toBeDefined();
  });

  it("kräver bekräftelse innan fastigheten tas bort", async () => {
    renderAs();
    const deleteButton = await screen.findByRole("button", {
      name: "Ta bort fastighet",
    });
    fireEvent.click(deleteButton);
    expect(
      screen.getByText(/Är du säker på att du vill ta bort fastigheten/),
    ).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
    expect(screen.getByRole("link", { name: "Solrosen" })).toBeDefined();
    fireEvent.click(deleteButton);
    fireEvent.click(
      screen.getByRole("button", { name: "Ja, ta bort fastigheten" }),
    );
    expect(
      await screen.findByText("Inga fastigheter registrerade ännu."),
    ).toBeDefined();
  });

  it("blockerar borttagning av fastighet med lägenheter", async () => {
    resetApartments([existingApartment]);
    renderAs();
    fireEvent.click(
      await screen.findByRole("button", { name: "Ta bort fastighet" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Ja, ta bort fastigheten" }),
    );
    expect(
      await screen.findByText(/Ta först bort fastighetens lägenheter/),
    ).toBeDefined();
    expect(screen.getByRole("link", { name: "Solrosen" })).toBeDefined();
  });

  it("ändrar lägenhetens nummer och våning", async () => {
    resetApartments([existingApartment]);
    renderAs("MANAGER", "/properties/1");
    await openApartmentEditor();
    fireEvent.change(screen.getByLabelText("Ändra lägenhetsnummer"), {
      target: { value: "2002" },
    });
    fireEvent.change(screen.getByLabelText("Ändra våning (valfritt)"), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Spara ändringar" }));
    expect(await screen.findByText("Lägenhet 2002")).toBeDefined();
    expect(screen.getByText("Våning 3")).toBeDefined();
  });

  it("visar fel när ändrat lägenhetsnummer redan finns", async () => {
    resetApartments([
      existingApartment,
      { ...existingApartment, id: 12, number: "1002" },
    ]);
    renderAs("MANAGER", "/properties/1");
    const row = (await screen.findByText("Lägenhet 1001")).closest("li")!;
    fireEvent.click(
      within(row).getByRole("button", { name: "Redigera lägenhet" }),
    );
    fireEvent.change(screen.getByLabelText("Ändra lägenhetsnummer"), {
      target: { value: "1002" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Spara ändringar" }));
    expect(
      await screen.findByText("Lägenhetsnumret finns redan i fastigheten."),
    ).toBeDefined();
  });

  it("kräver bekräftelse och tar bort en tom lägenhet", async () => {
    resetApartments([existingApartment]);
    renderAs("MANAGER", "/properties/1");
    fireEvent.click(
      await screen.findByRole("button", { name: "Ta bort lägenhet" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
    expect(screen.getByText("Lägenhet 1001")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Ta bort lägenhet" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Ja, ta bort lägenheten" }),
    );
    expect(
      await screen.findByText("Inga lägenheter registrerade ännu."),
    ).toBeDefined();
  });

  it("blockerar borttagning av en lägenhet med öppna ärenden och visar varför", async () => {
    resetApartments([existingApartment]);
    setTestApartmentTicketState(existingApartment.id, "OPEN");
    renderAs("MANAGER", "/properties/1");
    fireEvent.click(
      await screen.findByRole("button", { name: "Ta bort lägenhet" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Ja, ta bort lägenheten" }),
    );
    expect(
      await screen.findByText(
        "Lägenheten har öppna ärenden och kan inte tas bort.",
      ),
    ).toBeDefined();
    expect(screen.getByText("Lägenhet 1001")).toBeDefined();
  });

  it("blockerar också borttagning om det finns stängd ärendehistorik", async () => {
    resetApartments([existingApartment]);
    setTestApartmentTicketState(existingApartment.id, "CLOSED");
    renderAs("MANAGER", "/properties/1");
    fireEvent.click(
      await screen.findByRole("button", { name: "Ta bort lägenhet" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Ja, ta bort lägenheten" }),
    );
    expect(
      await screen.findByText(
        "Lägenheten har ärendehistorik och kan inte tas bort.",
      ),
    ).toBeDefined();
  });

  it.each(["TENANT", "TECHNICIAN"])(
    "%s får inte se redigerings- eller borttagningskontroller",
    async (role) => {
      renderAs(role, "/properties");
      expect(
        await screen.findByRole("heading", {
          name: role === "TENANT" ? "Mina ärenden" : "Mina uppdrag",
        }),
      ).toBeDefined();
      expect(
        screen.queryByRole("button", { name: "Redigera fastighet" }),
      ).toBeNull();
      expect(
        screen.queryByRole("button", { name: "Ta bort fastighet" }),
      ).toBeNull();
    },
  );
});
