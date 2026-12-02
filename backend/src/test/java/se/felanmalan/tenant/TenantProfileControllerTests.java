package se.felanmalan.tenant;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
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

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TenantProfileControllerTests {

    @Autowired MockMvc mvc;
    @Autowired TokenService tokens;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepository users;
    @Autowired PropertyRepository properties;
    @Autowired ApartmentRepository apartments;

    private User manager;
    private User tenant;
    private Property property;
    private Apartment occupied;
    private Apartment free;

    @BeforeEach
    void setUp() {
        manager = createUser("Förvaltare", "MANAGER");
        tenant = createUser("Anna Andersson", "TENANT");
        property = new Property("Solrosen", "Solrosvägen 1");
        property.setOwnerId(manager.getId());
        property = properties.saveAndFlush(property);
        occupied = new Apartment(property.getId(), "1001", 1);
        occupied.setTenantId(tenant.getId());
        occupied = apartments.saveAndFlush(occupied);
        free = apartments.saveAndFlush(new Apartment(property.getId(), "1002", 1));
    }

    @Test
    void managerSeesCurrentTenantsFullProfileWithPhone() throws Exception {
        tenant.setPhone("070-123 45 67");
        users.saveAndFlush(tenant);
        mvc.perform(get(url(property.getId(), occupied.getId()))
                .header("Authorization", bearer(manager)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.apartmentId").value(occupied.getId()))
                .andExpect(jsonPath("$.tenantId").value(tenant.getId()))
                .andExpect(jsonPath("$.name").value("Anna Andersson"))
                .andExpect(jsonPath("$.phone").value("070-123 45 67"))
                .andExpect(jsonPath("$.email").value(tenant.getEmail()))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void missingPhoneIsNullNotAPlaceholderInDatabase() throws Exception {
        mvc.perform(get(url(property.getId(), occupied.getId()))
                .header("Authorization", bearer(manager)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void apartmentWithoutActiveTenantShowsNotFound() throws Exception {
        mvc.perform(get(url(property.getId(), free.getId()))
                .header("Authorization", bearer(manager)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Lägenheten har ingen registrerad hyresgäst."));
    }

    @Test
    void anotherManagerCannotReadProfileEvenWithApartmentId() throws Exception {
        User other = createUser("Annan förvaltare", "MANAGER");
        mvc.perform(get(url(property.getId(), occupied.getId()))
                .header("Authorization", bearer(other)))
                .andExpect(status().isNotFound());
    }

    @Test
    void wrongPropertyIdCannotReadProfile() throws Exception {
        Property second = new Property("Björken", "Björkvägen 2");
        second.setOwnerId(manager.getId());
        second = properties.saveAndFlush(second);
        mvc.perform(get(url(second.getId(), occupied.getId()))
                .header("Authorization", bearer(manager)))
                .andExpect(status().isNotFound());
    }

    @Test
    void tenantAndTechnicianCannotAccessAndUnauthenticatedIsUnauthorized() throws Exception {
        mvc.perform(get(url(property.getId(), occupied.getId()))
                .header("Authorization", bearer(tenant)))
                .andExpect(status().isForbidden());
        mvc.perform(get(url(property.getId(), occupied.getId()))
                .header("Authorization", bearer(createUser("Tekniker", "TECHNICIAN"))))
                .andExpect(status().isForbidden());
        mvc.perform(get(url(property.getId(), occupied.getId())))
                .andExpect(status().isUnauthorized());
    }

    private String url(Long propertyId, Long apartmentId) {
        return "/api/properties/" + propertyId + "/apartments/" + apartmentId + "/tenant-profile";
    }

    private String bearer(User user) {
        return "Bearer " + tokens.createToken(user);
    }

    private User createUser(String name, String role) {
        Long id = jdbc.queryForObject("""
                insert into users (name, email, password_hash, role)
                select ?, ?, password_hash, ?::user_role
                from users where email = 'tekniker@felanmalan.se' returning id
                """, Long.class, name, UUID.randomUUID() + "@example.test", role);
        return users.findById(id).orElseThrow();
    }
}
