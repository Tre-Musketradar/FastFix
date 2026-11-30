package se.felanmalan.property;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

/** Felmeddelanden från fastighets- och lägenhets-API:t i formatet som apiFetch läser. */
@RestControllerAdvice(assignableTypes = { PropertyController.class, ApartmentController.class })
public class PropertyErrorHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handle(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .body(Map.of("message", exception.getReason() == null
                        ? "Åtgärden kunde inte genomföras." : exception.getReason()));
    }
}
