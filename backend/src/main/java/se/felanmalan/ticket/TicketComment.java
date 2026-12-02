package se.felanmalan.ticket;

import java.time.OffsetDateTime;

import se.felanmalan.user.Role;

/** En kommentar på ett ärende, med författarens namn och roll. */
public record TicketComment(
        Long id,
        Long authorId,
        String authorName,
        Role authorRole,
        String body,
        OffsetDateTime createdAt) {
}
