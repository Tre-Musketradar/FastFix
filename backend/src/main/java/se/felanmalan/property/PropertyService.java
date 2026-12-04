package se.felanmalan.property;

import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PropertyService {

    private final PropertyRepository propertyRepository;
    private final ApartmentRepository apartmentRepository;

    public PropertyService(PropertyRepository propertyRepository, ApartmentRepository apartmentRepository) {
        this.propertyRepository = propertyRepository;
        this.apartmentRepository = apartmentRepository;
    }

    public Property createProperty(CreatePropertyRequest request, Long ownerId) {
        Property property = new Property(request.name().trim(), request.address().trim());
        property.setOwnerId(ownerId);
        return propertyRepository.save(property);
    }

    public List<Property> listProperties(Long ownerId) {
        return propertyRepository.findByOwnerIdOrderByIdDesc(ownerId);
    }

    @Transactional
    public Property updateProperty(Long propertyId, CreatePropertyRequest request, Long managerId) {
        Property property = ownedProperty(propertyId, managerId);
        property.setName(request.name().trim());
        property.setAddress(request.address().trim());
        return propertyRepository.save(property);
    }

    @Transactional
    public void deleteProperty(Long propertyId, Long managerId) {
        Property property = ownedProperty(propertyId, managerId);
        // DB har ON DELETE CASCADE från fastighet till lägenheter. Tillåt inte
        // ett oavsiktligt borttagande av flera lägenheter och deras kopplingar.
        if (apartmentRepository.existsByPropertyId(propertyId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ta först bort fastighetens lägenheter innan du tar bort fastigheten.");
        }
        try {
            propertyRepository.delete(property);
            propertyRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Fastigheten används fortfarande och kan inte tas bort.", exception);
        }
    }

    private Property ownedProperty(Long propertyId, Long managerId) {
        return propertyRepository.findByIdAndOwnerId(propertyId, managerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Fastigheten hittades inte."));
    }
}
