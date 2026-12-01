package se.felanmalan.ticket;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import se.felanmalan.user.Role;

/**
 * Vem får se ett ärende? Hyresgästen i lägenheten, den tilldelade teknikern och
 * förvaltaren som äger fastigheten. Används av historiken och kommentarerna.
 */
@Component
public class TicketAccess {

    private final JdbcTemplate jdbc;

    public TicketAccess(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Svarar 404 även för andras ärenden, så att vi inte avslöjar att de finns. */
    public void requireVisible(Long ticketId, Long userId, Role role) {
        Boolean allowed = jdbc.queryForObject("""
                select exists (
                    select 1
                    from tickets t
                    join apartments a on a.id = t.apartment_id
                    join properties p on p.id = a.property_id
                    where t.id = ?
                      and ((? = 'TENANT' and a.tenant_id = ?)
                        or (? = 'TECHNICIAN' and t.assigned_to = ?)
                        or (? = 'MANAGER' and p.owner_id = ?))
                )
                """, Boolean.class,
                ticketId, role.name(), userId, role.name(), userId, role.name(), userId);

        if (!Boolean.TRUE.equals(allowed)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ärendet hittades inte");
        }
    }
}
