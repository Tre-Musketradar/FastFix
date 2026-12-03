package se.felanmalan.ticket;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateTicketRequest(
        @NotNull(message = "Välj en kategori")
        TicketCategory category,

        @NotBlank(message = "Ange rum")
        @Size(max = 50, message = "Rummet får vara högst 50 tecken")
        String room,

        @NotBlank(message = "Beskriv felet")
        String description,

        @NotNull(message = "Välj om huvudnyckel får användas")
        Boolean masterKeyAllowed
) {
}
