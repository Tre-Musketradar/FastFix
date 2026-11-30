package se.felanmalan.ticket;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import se.felanmalan.property.Apartment;
import se.felanmalan.property.ApartmentRepository;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final ApartmentRepository apartmentRepository;

    public TicketService(TicketRepository ticketRepository, ApartmentRepository apartmentRepository) {
        this.ticketRepository = ticketRepository;
        this.apartmentRepository = apartmentRepository;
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

    return TenantTicketResponse.from(saved);
}


}
