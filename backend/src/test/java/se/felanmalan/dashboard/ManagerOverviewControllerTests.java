package se.felanmalan.dashboard;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import se.felanmalan.auth.TokenService;
import se.felanmalan.property.Apartment;
import se.felanmalan.property.ApartmentRepository;
import se.felanmalan.property.Property;
import se.felanmalan.property.PropertyRepository;
import se.felanmalan.ticket.Ticket;
import se.felanmalan.ticket.TicketCategory;
import se.felanmalan.ticket.TicketRepository;
import se.felanmalan.ticket.TicketStatus;
import se.felanmalan.user.User;
import se.felanmalan.user.UserRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ManagerOverviewControllerTests {

    @Autowired MockMvc mvc;
    @Autowired TokenService tokens;
    @Autowired UserRepository users;
    @Autowired PropertyRepository properties;
    @Autowired ApartmentRepository apartments;
    @Autowired TicketRepository tickets;
    @Autowired JdbcTemplate jdbc;

    @Test
    void overviewIncludesClosedAndOpenTicketsOnlyFromManagersProperties() throws Exception {
        User tenant = users.findByEmail("hyresgast@felanmalan.se").orElseThrow();
        User manager = newManager("Översiktsförvaltaren");
        Property property = newProperty(manager, "Testfastighet");
        Apartment apartment = apartments.saveAndFlush(new Apartment(property.getId(), "1001", 1));

        Ticket fresh = tickets.saveAndFlush(
                new Ticket(apartment.getId(), tenant.getId(), TicketCategory.PLUMBING, "Kranen läcker"));
        Ticket closed = new Ticket(apartment.getId(), tenant.getId(), TicketCategory.OTHER, "Stängt ärende");
        ReflectionTestUtils.setField(closed, "status", TicketStatus.CLOSED);
        closed = tickets.saveAndFlush(closed);

        Property otherProperty = newProperty(newManager("Annan förvaltare"), "Annan fastighet");
        Apartment otherApartment = apartments.saveAndFlush(new Apartment(otherProperty.getId(), "9001", 2));
        tickets.saveAndFlush(new Ticket(otherApartment.getId(), tenant.getId(), TicketCategory.ELECTRICAL,
                "Någon annans felanmälan"));

        mvc.perform(get("/api/dashboard/manager")
                .header("Authorization", "Bearer " + tokens.createToken(manager)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[?(@.id == " + fresh.getId() + ")].status").value("NEW"))
                .andExpect(jsonPath("$[?(@.id == " + closed.getId() + ")].status").value("CLOSED"))
                .andExpect(jsonPath("$[0].propertyName").value(property.getName()));
    }

    @Test
    void tenantsAndTechniciansAreForbidden() throws Exception {
        for (String email : new String[]{"hyresgast@felanmalan.se", "tekniker@felanmalan.se"}) {
            User user = users.findByEmail(email).orElseThrow();
            mvc.perform(get("/api/dashboard/manager")
                    .header("Authorization", "Bearer " + tokens.createToken(user)))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    void anonymousRequestIsUnauthorized() throws Exception {
        mvc.perform(get("/api/dashboard/manager")).andExpect(status().isUnauthorized());
    }

    private User newManager(String name) {
        Long id = jdbc.queryForObject("""
                insert into users (name, email, password_hash, role)
                select ?, ?, password_hash, 'MANAGER'::user_role
                from users where email = 'forvaltare@felanmalan.se' returning id
                """, Long.class, name, UUID.randomUUID() + "@example.test");
        return users.findById(id).orElseThrow();
    }

    private Property newProperty(User owner, String name) {
        Property property = new Property(name, "Testgatan 1");
        property.setOwnerId(owner.getId());
        return properties.saveAndFlush(property);
    }
}
