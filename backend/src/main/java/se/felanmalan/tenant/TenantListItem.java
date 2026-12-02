package se.felanmalan.tenant;

/** En rad i förvaltarens tabell över hyresgäster (#95). Lägenhet och fastighet är null utan lägenhet. */
public record TenantListItem(
        Long id,
        String firstName,
        String lastName,
        String name,
        String email,
        String phone,
        Long apartmentId,
        String apartmentNumber,
        Long propertyId,
        String propertyName
) {
}
