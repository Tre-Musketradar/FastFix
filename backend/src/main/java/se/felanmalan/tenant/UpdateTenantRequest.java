package se.felanmalan.tenant;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** #95: förvaltaren ändrar uppgifterna. apartmentId null = ingen lägenhet. */
public record UpdateTenantRequest(
        @NotBlank(message = "Förnamn måste anges")
        @Size(max = 50, message = "Förnamnet får vara högst 50 tecken")
        String firstName,

        @NotBlank(message = "Efternamn måste anges")
        @Size(max = 50, message = "Efternamnet får vara högst 50 tecken")
        String lastName,

        @NotBlank(message = "E-postadress måste anges")
        @Email(message = "Ogiltig e-postadress")
        String email,

        @Size(max = 40, message = "Telefonnumret får vara högst 40 tecken")
        String phone,

        Long apartmentId
) {
}
