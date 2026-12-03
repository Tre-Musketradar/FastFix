package se.felanmalan.tenant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import se.felanmalan.auth.TokenService;
import se.felanmalan.property.Apartment;
import se.felanmalan.property.ApartmentRepository;
import se.felanmalan.property.Property;
import se.felanmalan.property.PropertyRepository;
import se.felanmalan.ticket.Ticket;
import se.felanmalan.ticket.TicketCategory;
import se.felanmalan.ticket.TicketRepository;
import se.felanmalan.user.Role;
import se.felanmalan.user.User;
import se.felanmalan.user.UserRepository;

/** #95: förvaltarens tabell över hyresgäster: lista, ändra, flytta och ta bort. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TenantManagementControllerTests {

    @Autowired MockMvc mvc;
    @Autowired TokenService tokens;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepository users;
    @Autowired PropertyRepository properties;
    @Autowired ApartmentRepository apartments;
    @Autowired TicketRepository tickets;

    private User manager;
    private User otherManager;
    private User tenant;
    private User otherTenant;
    private User homeless;
    private Apartment home;
    private Apartment free;
    private Apartment occupied;
    private Apartment othersApartment;

    @BeforeEach
    void setup() {
        manager = newUser("Maja", "Förvaltare", Role.MANAGER);
        otherManager = newUser("Olle", "Förvaltare", Role.MANAGER);
        tenant = newUser("Anna", "Andersson", Role.TENANT);
        otherTenant = newUser("Bo", "Bengtsson", Role.TENANT);
        homeless = newUser("Cecilia", "Carlsson", Role.TENANT);

        Property property = newProperty("Hyresgästfastigheten", manager);
        home = newApartment(property, "1001", tenant);
        free = newApartment(property, "1002", null);
        occupied = newApartment(property, "1003", newUser("Dan", "Dahl", Role.TENANT));
        othersApartment = newApartment(newProperty("Annans fastighet", otherManager), "2001", otherTenant);
    }

    @Test
    void managerSeesOwnTenantsAndTenantsWithoutApartment() throws Exception {
        mvc.perform(get("/api/tenants").header("Authorization", bearer(manager)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)].firstName", tenant.getId()).value("Anna"))
                .andExpect(jsonPath("$[?(@.id == %d)].lastName", tenant.getId()).value("Andersson"))
                .andExpect(jsonPath("$[?(@.id == %d)].apartmentNumber", tenant.getId()).value("1001"))
                .andExpect(jsonPath("$[?(@.id == %d)].propertyName", tenant.getId())
                        .value("Hyresgästfastigheten"))
                .andExpect(jsonPath("$[?(@.id == %d)].apartmentId", homeless.getId())
                        .value(Matchers.contains(Matchers.nullValue())))
                .andExpect(jsonPath("$[?(@.id == %d)]", otherTenant.getId()).isEmpty())
                .andExpect(jsonPath("$[?(@.id == %d)]", manager.getId()).isEmpty());
    }

    @Test
    void onlyManagersCanUseTheTenantList() throws Exception {
        mvc.perform(get("/api/tenants").header("Authorization", bearer(tenant)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/tenants")).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/tenants/{id}", tenant.getId()).header("Authorization", bearer(tenant))
                .contentType(MediaType.APPLICATION_JSON).content(update("A", "B", "a@b.se", null, null)))
                .andExpect(status().isForbidden());
    }

    @Test
    void managerUpdatesContactDetailsAndNameStaysInSync() throws Exception {
        String email = UUID.randomUUID() + "@Example.test";
        putTenant(tenant, update(" Anna Maria ", " Ek ", email, " 070-111 22 33 ", home.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Anna Maria"))
                .andExpect(jsonPath("$.lastName").value("Ek"))
                .andExpect(jsonPath("$.name").value("Anna Maria Ek"))
                .andExpect(jsonPath("$.email").value(email.toLowerCase()))
                .andExpect(jsonPath("$.phone").value("070-111 22 33"))
                .andExpect(jsonPath("$.apartmentId").value(home.getId().intValue()));

        User saved = users.findById(tenant.getId()).orElseThrow();
        assertThat(saved.getName()).isEqualTo("Anna Maria Ek");
        assertThat(apartments.findById(home.getId()).orElseThrow().getTenantId()).isEqualTo(tenant.getId());
    }

    @Test
    void invalidOrTakenDetailsAreRejected() throws Exception {
        putTenant(tenant, update(" ", "Andersson", "anna@example.test", null, home.getId()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Förnamn måste anges"));
        putTenant(tenant, update("Anna", "Andersson", otherTenant.getEmail(), null, home.getId()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("E-postadressen används redan."));
    }

    @Test
    void managerMovesTenantToAnotherFreeApartment() throws Exception {
        putTenant(tenant, update("Anna", "Andersson", tenant.getEmail(), null, free.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentNumber").value("1002"));
        assertThat(apartments.findById(home.getId()).orElseThrow().getTenantId()).isNull();
        assertThat(apartments.findById(free.getId()).orElseThrow().getTenantId()).isEqualTo(tenant.getId());
    }

    @Test
    void tenantCannotMoveToOccupiedOrOthersApartment() throws Exception {
        putTenant(tenant, update("Anna", "Andersson", tenant.getEmail(), null, occupied.getId()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Lägenheten har redan en hyresgäst."));
        putTenant(tenant, update("Anna", "Andersson", tenant.getEmail(), null, othersApartment.getId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Lägenheten hittades inte."));
        // Inget ändrades
        assertThat(apartments.findById(home.getId()).orElseThrow().getTenantId()).isEqualTo(tenant.getId());
    }

    @Test
    void tenantCanBeUnassignedAndAssignedAgain() throws Exception {
        putTenant(tenant, update("Anna", "Andersson", tenant.getEmail(), null, null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentId").doesNotExist());
        assertThat(apartments.findById(home.getId()).orElseThrow().getTenantId()).isNull();

        putTenant(homeless, update("Cecilia", "Carlsson", homeless.getEmail(), null, home.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentNumber").value("1001"));
    }

    @Test
    void managerCannotChangeOrDeleteOthersTenants() throws Exception {
        putTenant(otherTenant, update("Bo", "Bengtsson", otherTenant.getEmail(), null, null))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Hyresgästen hittades inte."));
        mvc.perform(delete("/api/tenants/{id}", otherTenant.getId()).header("Authorization", bearer(manager)))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/tenants/{id}", otherManager.getId()).header("Authorization", bearer(manager)))
                .andExpect(status().isNotFound());
        assertThat(users.findById(otherTenant.getId())).isPresent();
    }

    @Test
    void tenantWithoutHistoryIsDeletedAndApartmentBecomesFree() throws Exception {
        mvc.perform(delete("/api/tenants/{id}", tenant.getId()).header("Authorization", bearer(manager)))
                .andExpect(status().isNoContent());
        assertThat(users.findById(tenant.getId())).isEmpty();
        assertThat(jdbc.queryForObject("select tenant_id from apartments where id = ?", Long.class,
                home.getId())).isNull();
    }

    @Test
    void tenantWithTicketsOrCommentsIsNotDeleted() throws Exception {
        Ticket ticket = tickets.saveAndFlush(
                new Ticket(home.getId(), tenant.getId(), TicketCategory.PLUMBING, "Kranen läcker"));
        mvc.perform(delete("/api/tenants/{id}", tenant.getId()).header("Authorization", bearer(manager)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("Hyresgästen har ärenden eller kommentarer och kan inte tas bort."));

        // Bara en kommentar (ärendet skapat av någon annan) räcker också.
        jdbc.update("insert into comments (ticket_id, author_id, body) values (?, ?, 'Hej')",
                ticket.getId(), homeless.getId());
        mvc.perform(delete("/api/tenants/{id}", homeless.getId()).header("Authorization", bearer(manager)))
                .andExpect(status().isConflict());
        assertThat(users.findById(tenant.getId())).isPresent();
        assertThat(users.findById(homeless.getId())).isPresent();
    }

    private ResultActions putTenant(User target, String body) throws Exception {
        return mvc.perform(put("/api/tenants/{id}", target.getId())
                .header("Authorization", bearer(manager))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private static String update(String first, String last, String email, String phone, Long apartmentId) {
        return """
                {"firstName":"%s","lastName":"%s","email":"%s","phone":%s,"apartmentId":%s}
                """.formatted(first, last, email, phone == null ? "null" : "\"" + phone + "\"",
                apartmentId == null ? "null" : apartmentId.toString());
    }

    private User newUser(String first, String last, Role role) {
        Long id = jdbc.queryForObject("""
                insert into users (name, first_name, last_name, email, password_hash, role)
                values (?, ?, ?, ?, 'test-only-hash', ?::user_role)
                returning id
                """, Long.class, first + " " + last, first, last,
                UUID.randomUUID() + "@example.test", role.name());
        return users.findById(id).orElseThrow();
    }

    private Property newProperty(String name, User owner) {
        Property property = new Property(name, "Testvägen 5");
        property.setOwnerId(owner.getId());
        return properties.saveAndFlush(property);
    }

    private Apartment newApartment(Property property, String number, User tenantUser) {
        // Via entiteten (inte SQL), så att Hibernate inte har ett gammalt värde i minnet.
        Apartment apartment = new Apartment(property.getId(), number, 1);
        if (tenantUser != null) {
            apartment.setTenantId(tenantUser.getId());
        }
        return apartments.saveAndFlush(apartment);
    }

    private String bearer(User user) {
        return "Bearer " + tokens.createToken(user);
    }
}
