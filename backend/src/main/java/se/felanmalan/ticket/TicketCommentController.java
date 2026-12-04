package se.felanmalan.ticket;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import se.felanmalan.auth.MessageResponse;
import se.felanmalan.user.Role;

@RestController
@RequestMapping("/api/tickets/{ticketId}/comments")
@PreAuthorize("hasAnyRole('TENANT', 'TECHNICIAN', 'MANAGER')")
public class TicketCommentController {

    private final TicketCommentService comments;

    public TicketCommentController(TicketCommentService comments) {
        this.comments = comments;
    }

    @GetMapping
    public List<TicketComment> list(@PathVariable Long ticketId, @AuthenticationPrincipal Jwt jwt) {
        return comments.commentsFor(ticketId, userId(jwt), role(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TicketComment add(@PathVariable Long ticketId,
            @Valid @RequestBody CreateCommentRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return comments.addComment(ticketId, userId(jwt), role(jwt), request.body());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<MessageResponse> invalid(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(error -> error.getDefaultMessage())
                .orElse("Ogiltig kommentar");
        return ResponseEntity.badRequest().body(new MessageResponse(message));
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<MessageResponse> status(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .body(new MessageResponse(exception.getReason()));
    }

    private static Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    private static Role role(Jwt jwt) {
        return Role.valueOf(jwt.getClaimAsString("role"));
    }
}
