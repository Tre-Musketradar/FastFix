package se.felanmalan.dashboard;

import java.util.List;

import org.springframework.stereotype.Service;

import se.felanmalan.ticket.TicketRepository;

@Service
public class ManagerOverviewService {

    private final TicketRepository tickets;

    public ManagerOverviewService(TicketRepository tickets) {
        this.tickets = tickets;
    }

    // Innehåller alla statusar, även CLOSED, men bara för förvaltarens fastigheter.
    public List<ManagerOverviewTicket> listTickets(Long managerId) {
        return tickets.findAllForManagerOverview(managerId);
    }
}
