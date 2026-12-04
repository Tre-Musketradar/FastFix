package se.felanmalan.ticket;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import se.felanmalan.user.Role;

@Service
public class TicketHistoryService {

    private final JdbcTemplate jdbc;
    private final TicketAccess access;

    public TicketHistoryService(JdbcTemplate jdbc, TicketAccess access) {
        this.jdbc = jdbc;
        this.access = access;
    }

    @Transactional(readOnly = true)
    public List<TicketHistoryEntry> historyFor(Long ticketId, Long userId, Role role) {
        // Samma regler som de befintliga ärendelistorna (TicketAccess).
        access.requireVisible(ticketId, userId, role);

        // status_history används redan av tilldelning, statusändring och stängning.
        // Ordna efter tid och därefter ID om två ändringar har samma tidsstämpel.
        return jdbc.query("""
                select h.id, h.old_status::text as old_status,
                       h.new_status::text as new_status,
                       h.changed_by, u.name as changed_by_name, h.changed_at
                from status_history h
                join users u on u.id = h.changed_by
                where h.ticket_id = ?
                order by h.changed_at asc, h.id asc
                """, (rs, rowNum) -> {
                    String oldStatus = rs.getString("old_status");
                    return new TicketHistoryEntry(
                            rs.getLong("id"),
                            oldStatus == null ? null : TicketStatus.valueOf(oldStatus),
                            TicketStatus.valueOf(rs.getString("new_status")),
                            rs.getLong("changed_by"),
                            rs.getString("changed_by_name"),
                            rs.getObject("changed_at", java.time.OffsetDateTime.class));
                }, ticketId);
    }
}
