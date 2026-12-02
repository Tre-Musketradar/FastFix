package se.felanmalan.tenant;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/properties/{propertyId}/apartments/{apartmentId}/tenant-profile")
@PreAuthorize("hasRole('MANAGER')")
public class TenantProfileController {

    private final TenantProfileService profiles;

    public TenantProfileController(TenantProfileService profiles) {
        this.profiles = profiles;
    }

    @GetMapping
    public TenantProfileResponse profile(@PathVariable Long propertyId,
                                         @PathVariable Long apartmentId,
                                         @AuthenticationPrincipal Jwt jwt) {
        return profiles.getProfile(propertyId, apartmentId, Long.valueOf(jwt.getSubject()));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handle(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .body(Map.of("message", exception.getReason() == null
                        ? "Hyresgästprofilen kunde inte hämtas." : exception.getReason()));
    }
}
