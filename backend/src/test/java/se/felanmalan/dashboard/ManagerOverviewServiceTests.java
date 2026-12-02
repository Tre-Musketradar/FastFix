package se.felanmalan.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import se.felanmalan.ticket.TicketCategory;
import se.felanmalan.ticket.TicketPriority;
import se.felanmalan.ticket.TicketRepository;
import se.felanmalan.ticket.TicketStatus;

class ManagerOverviewServiceTests {

    @Test
    void returnsAllManagerTicketsIncludingClosed() {
        TicketRepository tickets = mock(TicketRepository.class);
        ManagerOverviewService service = new ManagerOverviewService(tickets);
        ManagerOverviewTicket closed = new ManagerOverviewTicket(
                1L, 10L, "Solrosen", "1001",
                TicketCategory.PLUMBING, TicketPriority.NORMAL, TicketStatus.CLOSED,
                "Avslutad felanmälan", "Ali Hassan", OffsetDateTime.now());
        when(tickets.findAllForManagerOverview(5L)).thenReturn(List.of(closed));

        assertThat(service.listTickets(5L)).containsExactly(closed);
        verify(tickets).findAllForManagerOverview(5L);
    }
}
