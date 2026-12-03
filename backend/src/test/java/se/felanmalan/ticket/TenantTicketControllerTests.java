package se.felanmalan.ticket;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import se.felanmalan.auth.TokenService;
import se.felanmalan.property.Apartment;
import se.felanmalan.property.ApartmentRepository;
import se.felanmalan.property.Property;
import se.felanmalan.property.PropertyRepository;
import se.felanmalan.user.User;
import se.felanmalan.user.UserRepository;

// Mot riktig databas. Varje test skapar egna användare, fastighet och lägenhet.
// @Transactional rullar tillbaka allt efter varje test.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TenantTicketControllerTests {

    @Autowired MockMvc mvc;
    @Autowired TokenService tokens;
    @Autowired UserRepository users;
    @Autowired PropertyRepository properties;
    @Autowired ApartmentRepository apartments;
    @Autowired TicketRepository tickets;
    @Autowired JdbcTemplate jdbc;

    @Test
    void tenantWithApartmentCreatesTicketWithStatusNew() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        Apartment apartment = newApartment(manager, tenant);

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","room":"Kök","description":"Kranen droppar","masterKeyAllowed":false}
                    """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.apartmentId").value(apartment.getId()))
                .andExpect(jsonPath("$.category").value("PLUMBING"))
                .andExpect(jsonPath("$.room").value("Kök"))
                .andExpect(jsonPath("$.description").value("Kranen droppar"))
                .andExpect(jsonPath("$.masterKeyAllowed").value(false))
                .andExpect(jsonPath("$.status").value("NEW"))
                .andExpect(jsonPath("$.priority").value("NORMAL"));
    }

        @Test
    void createdTicketWritesInitialStatusHistoryRow() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        Apartment apartment = newApartment(manager, tenant);

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","room":"Kök","description":"Kranen droppar","masterKeyAllowed":false}
                    """))
                .andExpect(status().isCreated());

        Long historyRows = jdbc.queryForObject("""
                select count(*)
                from status_history sh
                join tickets t on t.id = sh.ticket_id
                where t.apartment_id = ?
                  and sh.old_status is null
                  and sh.new_status = 'NEW'
                  and sh.changed_by = ?
                """, Long.class, apartment.getId(), tenant.getId());

        assertThat(historyRows).isEqualTo(1L);
    }


    @Test
    void apartmentIdInBodyIsIgnoredAndTicketUsesTenantsApartment() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        Apartment apartment = newApartment(manager, tenant);
        Apartment otherApartment = newApartment(manager, newUser("Annan hyresgäst", "TENANT"));

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"apartmentId":%d,"category":"OTHER","room":"Hall","description":"Lampa blinkar","masterKeyAllowed":true}
                    """.formatted(otherApartment.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.apartmentId").value(apartment.getId()));
    }

    @Test
    void priorityInBodyIsIgnoredAndDefaultsToNormal() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        newApartment(manager, tenant);

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","room":"Kök","description":"Vattenläcka","masterKeyAllowed":true,"priority":"URGENT"}
                    """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.priority").value("NORMAL"));
    }

    @Test
    void createdTicketAppearsInMyTickets() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        newApartment(manager, tenant);
        String token = tokens.createToken(tenant);

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"ELECTRICAL","room":"Vardagsrum","description":"Eluttag fungerar inte","masterKeyAllowed":false}
                    """))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/tickets/mine")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].description").value("Eluttag fungerar inte"))
                .andExpect(jsonPath("$[0].status").value("NEW"));
    }

    @Test
    void missingDescriptionIsRejectedAndNothingIsSaved() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        newApartment(manager, tenant);
        long before = tickets.count();

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","room":"Kök","masterKeyAllowed":false}
                    """))
                .andExpect(status().isBadRequest());

        assertThat(tickets.count()).isEqualTo(before);
    }

    @Test
    void blankDescriptionIsRejected() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        newApartment(manager, tenant);

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","room":"Kök","description":"   ","masterKeyAllowed":false}
                    """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Beskriv felet"));
    }

    @Test
    void missingMasterKeyChoiceIsRejected() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        newApartment(manager, tenant);

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","room":"Kök","description":"Kranen droppar"}
                    """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Välj om huvudnyckel får användas"));
    }

    @Test
    void missingRoomIsRejected() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        newApartment(manager, tenant);

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","description":"Kranen droppar","masterKeyAllowed":false}
                    """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Ange rum"));
    }

    @Test
    void roomLongerThan50CharactersIsRejected() throws Exception {
        User manager = newUser("Testförvaltare", "MANAGER");
        User tenant = newUser("Testhyresgäst", "TENANT");
        newApartment(manager, tenant);
        String longRoom = "x".repeat(51);

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","room":"%s","description":"Kranen droppar","masterKeyAllowed":false}
                    """.formatted(longRoom)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Rummet får vara högst 50 tecken"));
    }

    @Test
    void tenantWithoutApartmentGetsConflict() throws Exception {
        User tenant = newUser("Hemlös hyresgäst", "TENANT");

        mvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + tokens.createToken(tenant))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","room":"Kök","description":"Kranen droppar","masterKeyAllowed":false}
                    """))
                .andExpect(status().isConflict());
    }

    @Test
    void managerAndTechnicianCannotCreateTicket() throws Exception {
        String body = """
                {"category":"PLUMBING","room":"Kök","description":"Kranen droppar","masterKeyAllowed":false}
                """;
        for (String email : new String[]{"forvaltare@felanmalan.se", "tekniker@felanmalan.se"}) {
            User user = users.findByEmail(email).orElseThrow();
            mvc.perform(post("/api/tickets")
                            .header("Authorization", "Bearer " + tokens.createToken(user))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    void anonymousRequestIsUnauthorized() throws Exception {
        mvc.perform(post("/api/tickets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                    {"category":"PLUMBING","room":"Kök","description":"Kranen droppar","masterKeyAllowed":false}
                    """))
                .andExpect(status().isUnauthorized());
    }

    // Ny användare med samma lösenordshash som seed-teknikern.
    private User newUser(String name, String role) {
        Long id = jdbc.queryForObject("""
            insert into users (name, email, password_hash, role)
            select ?, ?, password_hash, ?::user_role
            from users where email = 'tekniker@felanmalan.se' returning id
            """, Long.class, name, UUID.randomUUID() + "@example.test", role);
        return users.findById(id).orElseThrow();
    }

    // Ny fastighet och lägenhet. Lägenheten kopplas till hyresgästen om tenant inte är null.
    private Apartment newApartment(User manager, User tenant) {
        Property property = new Property("Testfastigheten", "Testgatan 1");
        property.setOwnerId(manager.getId());
        property = properties.saveAndFlush(property);
        Apartment apartment = new Apartment(property.getId(), UUID.randomUUID().toString().substring(0, 8), 2);
        if (tenant != null) {
            apartment.setTenantId(tenant.getId());
        }
        return apartments.saveAndFlush(apartment);
    }
}
