package se.felanmalan.ticket;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Indata för POST /api/tickets/{id}/comments. */
public record CreateCommentRequest(
        @NotBlank(message = "Kommentaren får inte vara tom")
        @Size(max = 2000, message = "Kommentaren får vara högst 2000 tecken")
        String body) {
}
