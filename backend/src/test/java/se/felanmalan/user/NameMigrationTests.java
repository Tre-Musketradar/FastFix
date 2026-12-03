package se.felanmalan.user;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

/** V5 delar befintliga namn i förnamn och efternamn (#95). */
@SpringBootTest
@Transactional
class NameMigrationTests {

    @Autowired UserRepository users;

    @Test
    void seededUsersHaveFirstAndLastName() {
        User manager = users.findByEmail("forvaltare@felanmalan.se").orElseThrow();
        assertThat(manager.getFirstName()).isEqualTo("Maria");
        assertThat(manager.getLastName()).isEqualTo("Lindqvist");
        assertThat(manager.getName()).isEqualTo("Maria Lindqvist");
    }

    @Test
    void newUserGetsFullNameFromFirstAndLastName() {
        User user = new User("Anna Maria", "Ek", "x@example.test", "hash", Role.TENANT);
        assertThat(user.getName()).isEqualTo("Anna Maria Ek");
        user.updateContact("Bo", "Ek", "y@example.test", null);
        assertThat(user.getName()).isEqualTo("Bo Ek");
    }
}
