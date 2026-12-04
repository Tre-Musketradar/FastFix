package se.felanmalan.tenant;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import se.felanmalan.property.Apartment;
import se.felanmalan.property.ApartmentRepository;
import se.felanmalan.property.PropertyRepository;
import se.felanmalan.user.Role;
import se.felanmalan.user.User;
import se.felanmalan.user.UserRepository;

@Service
public class TenantProfileService {

    private final PropertyRepository properties;
    private final ApartmentRepository apartments;
    private final UserRepository users;

    public TenantProfileService(PropertyRepository properties, ApartmentRepository apartments,
                                UserRepository users) {
        this.properties = properties;
        this.apartments = apartments;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public TenantProfileResponse getProfile(Long propertyId, Long apartmentId, Long managerId) {
        // Kontrollera ägarskapet innan vi läser personuppgifter.
        if (!properties.existsByIdAndOwnerId(propertyId, managerId)) {
            throw notFound();
        }
        Apartment apartment = apartments.findByIdAndPropertyId(apartmentId, propertyId)
                .orElseThrow(this::notFound);
        if (apartment.getTenantId() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Lägenheten har ingen registrerad hyresgäst.");
        }
        User tenant = users.findById(apartment.getTenantId())
                .filter(user -> user.getRole() == Role.TENANT)
                .orElseThrow(this::notFound);

        return new TenantProfileResponse(apartment.getId(), tenant.getId(), tenant.getName(),
                blankAsNull(tenant.getPhone()), blankAsNull(tenant.getEmail()));
    }

    private String blankAsNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Hyresgästprofilen hittades inte.");
    }
}
