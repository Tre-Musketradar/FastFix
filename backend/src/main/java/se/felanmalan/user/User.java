package se.felanmalan.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * En användare: hyresgäst, tekniker eller förvaltare. Tabellen {@code users} skapas av Flyway.
 */
@Entity
@Table(name = "users")
public class User {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 100)
	private String name;

	// #95: förnamn och efternamn var för sig. name hålls lika med "förnamn efternamn".
	@Column(name = "first_name", length = 50)
	private String firstName;

	@Column(name = "last_name", length = 50)
	private String lastName;

	@Column(nullable = false, unique = true)
	private String email;

	@Column(name = "password_hash", nullable = false)
	private String passwordHash;

	@Column(length = 40)
	private String phone;

	// PostgreSQL-enum: utan @JdbcTypeCode försöker Hibernate spara varchar (beslut #7)
	@Enumerated(EnumType.STRING)
	@JdbcTypeCode(SqlTypes.NAMED_ENUM)
	@Column(nullable = false, columnDefinition = "user_role")
	private Role role;

	protected User() {
	}

	public User(String name, String email, String passwordHash, Role role) {
		this.name = name;
		this.email = email;
		this.passwordHash = passwordHash;
		this.role = role;
	}

	/** Ny användare med förnamn och efternamn; name blir "förnamn efternamn". */
	public User(String firstName, String lastName, String email, String passwordHash, Role role) {
		this(fullName(firstName, lastName), email, passwordHash, role);
		this.firstName = firstName;
		this.lastName = lastName;
	}

	/** Förvaltaren ändrar hyresgästens uppgifter (#95). */
	public void updateContact(String firstName, String lastName, String email, String phone) {
		this.firstName = firstName;
		this.lastName = lastName;
		this.name = fullName(firstName, lastName);
		this.email = email;
		this.phone = phone;
	}

	private static String fullName(String firstName, String lastName) {
		return (firstName + " " + lastName).trim();
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public String getFirstName() {
		return firstName;
	}

	public String getLastName() {
		return lastName;
	}

	public String getEmail() {
		return email;
	}

	public String getPhone() {
		return phone;
	}

	public void setPhone(String phone) {
		this.phone = phone;
	}

	public String getPasswordHash() {
		return passwordHash;
	}

	public Role getRole() {
		return role;
	}

}
