package se.felanmalan.dashboard;

import java.time.OffsetDateTime;

import se.felanmalan.ticket.TicketCategory;
import se.felanmalan.ticket.TicketPriority;
import se.felanmalan.ticket.TicketStatus;

/** Ett ärende i förvaltarens översikt, inklusive stängda ärenden. */
public record ManagerOverviewTicket(
        Long id,
        Long propertyId,
        String propertyName,
        String apartmentNumber,
        TicketCategory category,
        TicketPriority priority,
        TicketStatus status,
        String description,
        String assignedTechnicianName,
        OffsetDateTime createdAt
) {
}
