package se.felanmalan.dashboard;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class ManagerOverviewController {

    private final ManagerOverviewService overview;

    public ManagerOverviewController(ManagerOverviewService overview) {
        this.overview = overview;
    }

    @GetMapping("/manager")
    @PreAuthorize("hasRole('MANAGER')")
    public List<ManagerOverviewTicket> getManagerOverview(@AuthenticationPrincipal Jwt jwt) {
        return overview.listTickets(Long.valueOf(jwt.getSubject()));
    }
}
