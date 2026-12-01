package se.felanmalan.property;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class PropertyManagementServiceTests {
    private PropertyRepository properties;
    private ApartmentRepository apartments;
    private PropertyService service;

    @BeforeEach
    void setUp() {
        properties = mock(PropertyRepository.class);
        apartments = mock(ApartmentRepository.class);
        service = new PropertyService(properties, apartments);
    }

    @Test
    void updatesOwnedProperty() {
        Property property = new Property("Gamla namnet", "Gamla gatan");
        property.setOwnerId(1L);
        when(properties.findByIdAndOwnerId(5L, 1L)).thenReturn(Optional.of(property));
        when(properties.save(property)).thenReturn(property);

        Property updated = service.updateProperty(5L,
                new CreatePropertyRequest(" Nya namnet ", " Nya gatan "), 1L);

        assertThat(updated.getName()).isEqualTo("Nya namnet");
        assertThat(updated.getAddress()).isEqualTo("Nya gatan");
    }

    @Test
    void rejectsUpdateForDifferentOwner() {
        assertThatThrownBy(() -> service.updateProperty(5L,
                new CreatePropertyRequest("Namn", "Adress"), 2L))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        verify(properties, never()).save(any());
    }

    @Test
    void deletesEmptyOwnedProperty() {
        Property property = new Property("Tom", "Adress");
        when(properties.findByIdAndOwnerId(5L, 1L)).thenReturn(Optional.of(property));
        service.deleteProperty(5L, 1L);
        verify(properties).delete(property);
        verify(properties).flush();
    }

    @Test
    void rejectsPropertyDeletionWhenItHasApartments() {
        Property property = new Property("Fastighet", "Adress");
        when(properties.findByIdAndOwnerId(5L, 1L)).thenReturn(Optional.of(property));
        when(apartments.existsByPropertyId(5L)).thenReturn(true);
        assertThatThrownBy(() -> service.deleteProperty(5L, 1L))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        verify(properties, never()).delete(any());
    }

    @Test
    void rejectsDeletionForDifferentOwner() {
        assertThatThrownBy(() -> service.deleteProperty(5L, 2L))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        verify(properties, never()).delete(any());
    }
}
