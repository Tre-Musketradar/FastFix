package se.felanmalan.property;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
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

    // @Valid i requesten: visa meddelandet från första fältet, t.ex. "Namn måste anges".
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> invalid(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(FieldError::getDefaultMessage)
                .orElse("Ogiltiga uppgifter.");
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    // Felaktig JSON eller fel typ, t.ex. våning "tre" i stället för ett tal.
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> unreadable(HttpMessageNotReadableException exception) {
        return ResponseEntity.badRequest().body(Map.of("message", "Ogiltiga uppgifter."));
    }
}
