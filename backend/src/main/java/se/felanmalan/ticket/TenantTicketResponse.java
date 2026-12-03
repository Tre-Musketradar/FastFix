package se.felanmalan.ticket;

import java.time.OffsetDateTime;

public record TenantTicketResponse(
        Long id,
        Long apartmentId,
        TicketCategory category,
        String room,
        String description,
        boolean masterKeyAllowed,
        TicketPriority priority,
        TicketStatus status,
        OffsetDateTime createdAt,
        OffsetDateTime closedAt
) {

    public static TenantTicketResponse from(Ticket ticket) {
        return new TenantTicketResponse(
                ticket.getId(),
                ticket.getApartmentId(),
                ticket.getCategory(),
                ticket.getRoom(),
                ticket.getDescription(),
                ticket.isMasterKeyAllowed(),
                ticket.getPriority(),
                ticket.getStatus(),
                ticket.getCreatedAt(),
                ticket.getClosedAt());
    }
}
