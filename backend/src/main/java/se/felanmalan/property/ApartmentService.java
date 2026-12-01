package se.felanmalan.property;

import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ApartmentService {

    private final ApartmentRepository apartmentRepository;
    private final PropertyRepository propertyRepository;

    public ApartmentService(ApartmentRepository apartmentRepository, PropertyRepository propertyRepository) {
        this.apartmentRepository = apartmentRepository;
        this.propertyRepository = propertyRepository;
    }

    public List<Apartment> listApartments(Long propertyId, Long managerId) {
        requireOwnedProperty(propertyId, managerId);
        return apartmentRepository.findByPropertyIdOrderByIdDesc(propertyId);
    }

    public Apartment createApartment(Long propertyId, CreateApartmentRequest request, Long managerId) {
        requireOwnedProperty(propertyId, managerId);
        String number = request.number().trim();
        if (apartmentRepository.existsByPropertyIdAndNumber(propertyId, number)) {
            throw duplicateNumber();
        }
        Apartment apartment = new Apartment(propertyId, number, request.floor());
        try {
            return apartmentRepository.saveAndFlush(apartment);
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Lägenhetsnumret finns redan i fastigheten.", exception);
        }
    }

    @Transactional
    public Apartment updateApartment(Long propertyId, Long apartmentId, CreateApartmentRequest request,
            Long managerId) {
        Apartment apartment = ownedApartment(propertyId, apartmentId, managerId);
        String number = request.number().trim();
        if (apartmentRepository.existsByPropertyIdAndNumberAndIdNot(propertyId, number, apartmentId)) {
            throw duplicateNumber();
        }
        apartment.updateDetails(number, request.floor());
        try {
            return apartmentRepository.saveAndFlush(apartment);
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Lägenhetsnumret finns redan i fastigheten.", exception);
        }
    }

    @Transactional
    public void deleteApartment(Long propertyId, Long apartmentId, Long managerId) {
        Apartment apartment = ownedApartment(propertyId, apartmentId, managerId);
        if (apartmentRepository.hasOpenTickets(apartmentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Lägenheten har öppna ärenden och kan inte tas bort.");
        }
        // Behåll historiken även om alla ärenden är stängda (FK i V1__init.sql).
        if (apartmentRepository.hasAnyTickets(apartmentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Lägenheten har ärendehistorik och kan inte tas bort.");
        }
        if (apartment.getTenantId() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Lägenheten har en hyresgäst kopplad och kan inte tas bort.");
        }
        try {
            apartmentRepository.delete(apartment);
            apartmentRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Lägenheten används fortfarande och kan inte tas bort.", exception);
        }
    }

    private Apartment ownedApartment(Long propertyId, Long apartmentId, Long managerId) {
        requireOwnedProperty(propertyId, managerId);
        return apartmentRepository.findByIdAndPropertyId(apartmentId, propertyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Lägenheten hittades inte."));
    }

    private void requireOwnedProperty(Long propertyId, Long managerId) {
        if (!propertyRepository.existsByIdAndOwnerId(propertyId, managerId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Fastigheten hittades inte.");
        }
    }

    private ResponseStatusException duplicateNumber() {
        return new ResponseStatusException(HttpStatus.CONFLICT,
                "Lägenhetsnumret finns redan i fastigheten.");
    }
}
