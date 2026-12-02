package se.felanmalan.tenant;

/** Endast kontaktuppgifter till den aktiva hyresgästen i en lägenhet. */
public record TenantProfileResponse(
        Long apartmentId,
        Long tenantId,
        String name,
        String phone,
        String email
) {
}
