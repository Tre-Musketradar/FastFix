package se.felanmalan.tenant;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateTenantRequest(
        @NotBlank(message = "Förnamn måste anges")
        @Size(max = 50, message = "Förnamnet får vara högst 50 tecken")
        String firstName,

        @NotBlank(message = "Efternamn måste anges")
        @Size(max = 50, message = "Efternamnet får vara högst 50 tecken")
        String lastName,

        @NotBlank(message = "E-postadress måste anges")
        @Email(message = "Ogiltig e-postadress")
        String email,

        @NotBlank(message = "Lösenord måste anges")
        @Size(min = 8, message = "Lösenordet måste vara minst 8 tecken")
        String password,

        @NotNull(message = "Lägenhet måste anges")
        Long apartmentId,

        @Size(max = 40, message = "Telefonnumret får vara högst 40 tecken")
        String phone
) {
    // Utan telefonnummer, som i de flesta testerna.
    public CreateTenantRequest(String firstName, String lastName, String email, String password,
                               Long apartmentId) {
        this(firstName, lastName, email, password, apartmentId, null);
    }
}
