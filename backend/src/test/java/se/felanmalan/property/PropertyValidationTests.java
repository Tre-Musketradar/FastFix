package se.felanmalan.property;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import se.felanmalan.user.User;
import se.felanmalan.user.UserRepository;

/** Ogiltiga uppgifter ger 400 med ett "message" som frontend kan visa, inte Springs standardsvar. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PropertyValidationTests {

    @Autowired MockMvc mvc;
    @Autowired TokenService tokens;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepository users;
    @Autowired PropertyRepository properties;
    @Autowired ApartmentRepository apartments;

    private User manager;
    private Property property;
    private Apartment apartment;

    @BeforeEach
    void setup() {
        Long id = jdbc.queryForObject("""
                insert into users (name, email, password_hash, role)
                values ('Förvaltare Validering', ?, 'test-only-hash', 'MANAGER')
                returning id
                """, Long.class, UUID.randomUUID() + "@example.test");
        manager = users.findById(id).orElseThrow();
        Property newProperty = new Property("Valideringen", "Testvägen 3");
        newProperty.setOwnerId(manager.getId());
        property = properties.saveAndFlush(newProperty);
        apartment = apartments.saveAndFlush(new Apartment(property.getId(), "1001", 1));
    }

    @Test
    void blankPropertyFieldsGiveMessage() throws Exception {
        mvc.perform(json(post("/api/properties"), "{\"name\":\"  \",\"address\":\"Gatan 1\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Namn måste anges"))
                .andExpect(jsonPath("$.trace").doesNotExist());
        mvc.perform(json(put("/api/properties/{id}", property.getId()),
                "{\"name\":\"Nytt namn\",\"address\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Adress måste anges"));
    }

    @Test
    void blankApartmentNumberGivesMessage() throws Exception {
        mvc.perform(json(post("/api/properties/{id}/apartments", property.getId()),
                "{\"number\":\" \",\"floor\":1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Lägenhetsnummer måste anges"));
        mvc.perform(json(put("/api/properties/{id}/apartments/{aid}", property.getId(), apartment.getId()),
                "{\"number\":\"\",\"floor\":1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Lägenhetsnummer måste anges"));
    }

    @Test
    void floorThatIsNotANumberGivesMessage() throws Exception {
        mvc.perform(json(post("/api/properties/{id}/apartments", property.getId()),
                "{\"number\":\"1002\",\"floor\":\"tre\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Ogiltiga uppgifter."));
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.header("Authorization", "Bearer " + tokens.createToken(manager))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }
}
