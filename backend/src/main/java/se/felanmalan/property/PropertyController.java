package se.felanmalan.property;

import java.util.List;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/properties")
@PreAuthorize("hasRole('MANAGER')")
public class PropertyController {

    private final PropertyService propertyService;

    public PropertyController(PropertyService propertyService) {
        this.propertyService = propertyService;
    }

    @GetMapping
    public List<Property> getProperties(@AuthenticationPrincipal Jwt jwt) {
        return propertyService.listProperties(Long.valueOf(jwt.getSubject()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Property createProperty(@Valid @RequestBody CreatePropertyRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return propertyService.createProperty(request, Long.valueOf(jwt.getSubject()));
    }

    @PutMapping("/{propertyId}")
    public Property updateProperty(@PathVariable Long propertyId,
            @Valid @RequestBody CreatePropertyRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return propertyService.updateProperty(propertyId, request, Long.valueOf(jwt.getSubject()));
    }

    @DeleteMapping("/{propertyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProperty(@PathVariable Long propertyId, @AuthenticationPrincipal Jwt jwt) {
        propertyService.deleteProperty(propertyId, Long.valueOf(jwt.getSubject()));
    }
}
