package se.felanmalan.ticket;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import se.felanmalan.auth.TokenService;
import se.felanmalan.property.Apartment;
import se.felanmalan.property.ApartmentRepository;
import se.felanmalan.property.Property;
import se.felanmalan.property.PropertyRepository;
import se.felanmalan.user.Role;
import se.felanmalan.user.User;
import se.felanmalan.user.UserRepository;

/** Story 14: kommentarer, ordning, validering och åtkomst för alla tre roller mot PostgreSQL. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TicketCommentControllerTests {

    @Autowired MockMvc mvc;
    @Autowired TokenService tokens;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepository users;
    @Autowired PropertyRepository properties;
    @Autowired ApartmentRepository apartments;
    @Autowired TicketRepository tickets;

    private User tenant;
    private User technician;
    private User manager;
    private Ticket ticket;

    @BeforeEach
    void setup() {
        manager = newUser("Förvaltare Kommentar", Role.MANAGER);
        tenant = newUser("Hyresgäst Kommentar", Role.TENANT);
        technician = newUser("Tekniker Kommentar", Role.TECHNICIAN);

        Property property = new Property("Kommentarfastigheten", "Testvägen 2");
        property.setOwnerId(manager.getId());
        property = properties.saveAndFlush(property);

        Apartment apartment = apartments.saveAndFlush(new Apartment(property.getId(), "1001", 1));
        jdbc.update("update apartments set tenant_id = ? where id = ?", tenant.getId(), apartment.getId());

        ticket = new Ticket(apartment.getId(), tenant.getId(), TicketCategory.APPLIANCES, "Spisen värmer inte");
        ticket.assignTechnician(technician.getId());
        ticket = tickets.saveAndFlush(ticket);
    }

    @Test
    void everyoneSeesCommentsOldestFirstWithNameAndRole() throws Exception {
        // Sparas i omvänd tidsordning: tjänsten måste sortera på created_at, inte ID.
        addComment(technician, "Bytt två plattor.", "2026-11-20T10:00:00Z");
        addComment(tenant, "Det gäller de två främre plattorna.", "2026-11-20T08:00:00Z");

        for (User viewer : new User[] { tenant, technician, manager }) {
            mvc.perform(get("/api/tickets/{id}/comments", ticket.getId())
                    .header("Authorization", bearer(viewer)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.length()").value(2))
                    .andExpect(jsonPath("$[0].body").value("Det gäller de två främre plattorna."))
                    .andExpect(jsonPath("$[0].authorName").value("Hyresgäst Kommentar"))
                    .andExpect(jsonPath("$[0].authorRole").value("TENANT"))
                    .andExpect(jsonPath("$[0].authorId").value(tenant.getId().intValue()))
                    .andExpect(jsonPath("$[0].createdAt").isNotEmpty())
                    .andExpect(jsonPath("$[1].authorName").value("Tekniker Kommentar"))
                    .andExpect(jsonPath("$[1].authorRole").value("TECHNICIAN"));
        }
    }

    @Test
    void noCommentsReturnsEmptyList() throws Exception {
        mvc.perform(get("/api/tickets/{id}/comments", ticket.getId())
                .header("Authorization", bearer(tenant)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void tenantTechnicianAndManagerCanComment() throws Exception {
        for (User author : new User[] { tenant, technician, manager }) {
            mvc.perform(postComment(author, "  Hej från " + author.getName() + "  "))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.id").isNumber())
                    .andExpect(jsonPath("$.body").value("Hej från " + author.getName()))
                    .andExpect(jsonPath("$.authorName").value(author.getName()))
                    .andExpect(jsonPath("$.authorRole").value(author.getRole().name()))
                    .andExpect(jsonPath("$.createdAt").isNotEmpty());
        }
        assertThat(commentCount()).isEqualTo(3);
    }

    @Test
    void emptyCommentIsRejected() throws Exception {
        for (String body : new String[] { "", "   ", "\n\t" }) {
            mvc.perform(postComment(tenant, body))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Kommentaren får inte vara tom"));
        }
        mvc.perform(post("/api/tickets/{id}/comments", ticket.getId())
                .header("Authorization", bearer(tenant))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isBadRequest());
        assertThat(commentCount()).isZero();
    }

    @Test
    void tooLongCommentIsRejected() throws Exception {
        mvc.perform(postComment(tenant, "a".repeat(2001)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Kommentaren får vara högst 2000 tecken"));
        assertThat(commentCount()).isZero();
    }

    @Test
    void othersCannotSeeOrWriteComments() throws Exception {
        addComment(tenant, "Hemlig kommentar", "2026-11-20T08:00:00Z");
        User otherTenant = newUser("Annan hyresgäst", Role.TENANT);
        User otherTechnician = newUser("Annan tekniker", Role.TECHNICIAN);
        User otherManager = newUser("Annan förvaltare", Role.MANAGER);

        for (User viewer : new User[] { otherTenant, otherTechnician, otherManager }) {
            mvc.perform(get("/api/tickets/{id}/comments", ticket.getId())
                    .header("Authorization", bearer(viewer)))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.message").value("Ärendet hittades inte"));
            mvc.perform(postComment(viewer, "Får inte synas"))
                    .andExpect(status().isNotFound());
        }
        assertThat(commentCount()).isEqualTo(1);
    }

    @Test
    void unknownTicketReturnsNotFoundAndAnonymousReturnsUnauthorized() throws Exception {
        mvc.perform(get("/api/tickets/{id}/comments", Long.MAX_VALUE)
                .header("Authorization", bearer(manager)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/tickets/{id}/comments", ticket.getId()))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/tickets/{id}/comments", ticket.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"body\":\"Hej\"}"))
                .andExpect(status().isUnauthorized());
    }

    private MockHttpServletRequestBuilder postComment(User author, String body) {
        String escaped = body.replace("\\", "\\\\").replace("\"", "\\\"")
                .replace("\n", "\\n").replace("\t", "\\t");
        String json = "{\"body\":\"" + escaped + "\"}";
        return post("/api/tickets/{id}/comments", ticket.getId())
                .header("Authorization", bearer(author))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);
    }

    private void addComment(User author, String body, String when) {
        jdbc.update("""
                insert into comments (ticket_id, author_id, body, created_at)
                values (?, ?, ?, ?::timestamptz)
                """, ticket.getId(), author.getId(), body, when);
    }

    private int commentCount() {
        return jdbc.queryForObject("select count(*) from comments where ticket_id = ?",
                Integer.class, ticket.getId());
    }

    private User newUser(String name, Role role) {
        Long id = jdbc.queryForObject("""
                insert into users (name, email, password_hash, role)
                values (?, ?, 'test-only-hash', ?::user_role)
                returning id
                """, Long.class, name, UUID.randomUUID() + "@example.test", role.name());
        return users.findById(id).orElseThrow();
    }

    private String bearer(User user) {
        return "Bearer " + tokens.createToken(user);
    }
}
