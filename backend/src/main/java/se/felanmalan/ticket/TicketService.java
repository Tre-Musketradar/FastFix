package se.felanmalan.ticket;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import se.felanmalan.property.Apartment;
import se.felanmalan.property.ApartmentRepository;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final ApartmentRepository apartmentRepository;
    private final JdbcTemplate jdbc;

    public TicketService(
            TicketRepository ticketRepository,
            ApartmentRepository apartmentRepository,
            JdbcTemplate jdbc) {
        this.ticketRepository = ticketRepository;
        this.apartmentRepository = apartmentRepository;
        this.jdbc = jdbc;
    }

    // Förvaltarens alla ej stängda ärenden i de fastigheter som hen äger.
    public List<ManagerOpenTicketResponse> listOpenForManager(Long managerId) {
        return ticketRepository.findOpenForManager(managerId, TicketStatus.CLOSED, TicketStatus.NEW);
    }

    // Teknikern ser bara ärenden som är tilldelade hen. Åtgärdade och stängda visas inte.
    public List<TechnicianTicketResponse> listAssignedToTechnician(Long technicianId) {
        return ticketRepository.findAssignedToTechnician(
                technicianId, List.of(TicketStatus.RESOLVED, TicketStatus.CLOSED));
    }

    // Hyresgästen ser bara ärenden för sin egen lägenhet, nyaste först.
    // Utan lägenhet finns inga ärenden att visa, så då blir listan tom.
    public List<Ticket> listMyTickets(Long tenantId) {
        return apartmentRepository.findByTenantId(tenantId)
                .map(apartment -> ticketRepository.findByApartmentIdOrderByCreatedAtDescIdDesc(apartment.getId()))
                .orElse(List.of());
    }

    // Lägenheten tas från den inloggade hyresgästen, aldrig från requesten.
    // Status (NEW) och prioritet (NORMAL) sätts av entiteten.
    // Ärendet och första raden i historiken sparas i samma transaktion.
    @Transactional
    public TenantTicketResponse createTicket(Long tenantId, CreateTicketRequest request) {
        Apartment apartment = apartmentRepository.findByTenantId(tenantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT, "Du är inte kopplad till någon lägenhet."));

        Ticket saved = ticketRepository.saveAndFlush(new Ticket(
                apartment.getId(),
                tenantId,
                request.category(),
                request.room().trim(),
                request.description().trim(),
                request.masterKeyAllowed()));

        // Första raden i historiken: inget gammalt status, nytt status NEW.
        jdbc.update("""
                insert into status_history (ticket_id, old_status, new_status, changed_by)
                values (?, null, CAST(? AS ticket_status), ?)
                """, saved.getId(), saved.getStatus().name(), tenantId);

        return TenantTicketResponse.from(saved);
    }
}
