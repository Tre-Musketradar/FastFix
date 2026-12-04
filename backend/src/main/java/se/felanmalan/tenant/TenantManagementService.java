package se.felanmalan.tenant;

import java.util.List;
import java.util.Objects;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import se.felanmalan.property.Apartment;
import se.felanmalan.property.ApartmentRepository;
import se.felanmalan.property.PropertyRepository;
import se.felanmalan.user.User;
import se.felanmalan.user.UserRepository;

/**
 * #95: förvaltarens tabell över hyresgäster. Förvaltaren ser hyresgästerna i sina egna
 * fastigheter och hyresgäster utan lägenhet (de hör inte till någon förvaltare än).
 */
@Service
public class TenantManagementService {

    private static final String SELECT = """
            select u.id, coalesce(u.first_name, u.name) as first_name, coalesce(u.last_name, '') as last_name,
                   u.name, u.email, u.phone, a.id as apartment_id, a.number as apartment_number,
                   p.id as property_id, p.name as property_name
            from users u
            left join apartments a on a.tenant_id = u.id
            left join properties p on p.id = a.property_id
            where u.role = 'TENANT' and (a.id is null or p.owner_id = ?)
            """;

    private static final RowMapper<TenantListItem> ROW = (rs, rowNum) -> new TenantListItem(
            rs.getLong("id"),
            rs.getString("first_name"),
            rs.getString("last_name"),
            rs.getString("name"),
            rs.getString("email"),
            rs.getString("phone"),
            rs.getObject("apartment_id", Long.class),
            rs.getString("apartment_number"),
            rs.getObject("property_id", Long.class),
            rs.getString("property_name"));

    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final ApartmentRepository apartments;
    private final PropertyRepository properties;

    public TenantManagementService(JdbcTemplate jdbc, UserRepository users,
                                   ApartmentRepository apartments, PropertyRepository properties) {
        this.jdbc = jdbc;
        this.users = users;
        this.apartments = apartments;
        this.properties = properties;
    }

    @Transactional(readOnly = true)
    public List<TenantListItem> list(Long managerId) {
        return jdbc.query(SELECT + " order by last_name, first_name, u.id", ROW, managerId);
    }

    @Transactional
    public TenantListItem update(Long tenantId, UpdateTenantRequest request, Long managerId) {
        visible(tenantId, managerId);
        User tenant = users.findById(tenantId).orElseThrow(TenantManagementService::notFound);

        String email = request.email().trim().toLowerCase();
        users.findByEmail(email)
                .filter(other -> !other.getId().equals(tenantId))
                .ifPresent(other -> {
                    throw emailTaken();
                });

        String phone = request.phone() == null || request.phone().isBlank() ? null : request.phone().trim();
        tenant.updateContact(request.firstName().trim(), request.lastName().trim(), email, phone);
        try {
            users.saveAndFlush(tenant);
        } catch (DataIntegrityViolationException exception) {
            throw emailTaken();
        }

        moveTo(tenantId, request.apartmentId(), managerId);
        return visible(tenantId, managerId);
    }

    @Transactional
    public void delete(Long tenantId, Long managerId) {
        visible(tenantId, managerId);
        // Ärenden, kommentarer och historik pekar på användaren. Behåll dem hellre än att
        // radera hyresgästen (samma tanke som för lägenheter med ärenden, #26).
        Boolean hasHistory = jdbc.queryForObject("""
                select exists (select 1 from tickets where created_by = ?)
                    or exists (select 1 from comments where author_id = ?)
                    or exists (select 1 from status_history where changed_by = ?)
                """, Boolean.class, tenantId, tenantId, tenantId);
        if (Boolean.TRUE.equals(hasHistory)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Hyresgästen har ärenden eller kommentarer och kan inte tas bort.");
        }
        // apartments.tenant_id har ON DELETE SET NULL: lägenheten blir ledig.
        users.deleteById(tenantId);
        users.flush();
    }

    // Flytta hyresgästen. null = ingen lägenhet. Samma lägenhet som nu = ingen ändring.
    private void moveTo(Long tenantId, Long apartmentId, Long managerId) {
        Apartment current = apartments.findByTenantId(tenantId).orElse(null);
        if (current != null && Objects.equals(current.getId(), apartmentId)) {
            return;
        }

        Apartment target = null;
        if (apartmentId != null) {
            target = apartments.findById(apartmentId)
                    .filter(a -> properties.existsByIdAndOwnerId(a.getPropertyId(), managerId))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Lägenheten hittades inte."));
            if (target.getTenantId() != null) {
                throw apartmentTaken();
            }
        }

        // tenant_id är UNIQUE: töm den gamla lägenheten först.
        if (current != null) {
            current.setTenantId(null);
            apartments.saveAndFlush(current);
        }
        if (target != null) {
            target.setTenantId(tenantId);
            try {
                apartments.saveAndFlush(target);
            } catch (DataIntegrityViolationException exception) {
                throw apartmentTaken();
            }
        }
    }

    private TenantListItem visible(Long tenantId, Long managerId) {
        return jdbc.query(SELECT + " and u.id = ?", ROW, managerId, tenantId).stream()
                .findFirst()
                .orElseThrow(TenantManagementService::notFound);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Hyresgästen hittades inte.");
    }

    private static ResponseStatusException emailTaken() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "E-postadressen används redan.");
    }

    private static ResponseStatusException apartmentTaken() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Lägenheten har redan en hyresgäst.");
    }
}
