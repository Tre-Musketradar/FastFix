package se.felanmalan.ticket;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import se.felanmalan.user.Role;

// Story 14: hyresgästen, den tilldelade teknikern och förvaltaren kommenterar ärendet.
@Service
public class TicketCommentService {

    private static final String SELECT = """
            select c.id, c.author_id, u.name as author_name, u.role::text as author_role,
                   c.body, c.created_at
            from comments c
            join users u on u.id = c.author_id
            """;

    private static final RowMapper<TicketComment> ROW = (rs, rowNum) -> new TicketComment(
            rs.getLong("id"),
            rs.getLong("author_id"),
            rs.getString("author_name"),
            Role.valueOf(rs.getString("author_role")),
            rs.getString("body"),
            rs.getObject("created_at", OffsetDateTime.class));

    private final JdbcTemplate jdbc;
    private final TicketAccess access;

    public TicketCommentService(JdbcTemplate jdbc, TicketAccess access) {
        this.jdbc = jdbc;
        this.access = access;
    }

    @Transactional(readOnly = true)
    public List<TicketComment> commentsFor(Long ticketId, Long userId, Role role) {
        access.requireVisible(ticketId, userId, role);
        // Äldst först. ID avgör om två kommentarer har samma tid.
        return jdbc.query(SELECT + "where c.ticket_id = ? order by c.created_at asc, c.id asc",
                ROW, ticketId);
    }

    @Transactional
    public TicketComment addComment(Long ticketId, Long userId, Role role, String body) {
        access.requireVisible(ticketId, userId, role);
        Long id = jdbc.queryForObject("""
                insert into comments (ticket_id, author_id, body)
                values (?, ?, ?)
                returning id
                """, Long.class, ticketId, userId, body.trim());
        return jdbc.queryForObject(SELECT + "where c.id = ?", ROW, id);
    }
}
