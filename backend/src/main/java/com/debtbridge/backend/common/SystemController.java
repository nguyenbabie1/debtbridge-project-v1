package com.debtbridge.backend.common;

import com.debtbridge.backend.security.UserPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class SystemController {

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "service", "debtbridge-backend");
    }

    @GetMapping("/admin/ping")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> adminPing(@AuthenticationPrincipal UserPrincipal principal) {
        return Map.of("role", principal.getRole().name(), "kycStatus", principal.getKycStatus().name());
    }

    @GetMapping("/recipient/ping")
    @PreAuthorize("hasRole('RECIPIENT')")
    public Map<String, Object> recipientPing(@AuthenticationPrincipal UserPrincipal principal) {
        return Map.of("role", principal.getRole().name(), "kycStatus", principal.getKycStatus().name());
    }

    @GetMapping("/donor/ping")
    @PreAuthorize("hasRole('DONOR')")
    public Map<String, Object> donorPing(@AuthenticationPrincipal UserPrincipal principal) {
        return Map.of("role", principal.getRole().name(), "kycStatus", principal.getKycStatus().name());
    }

    @GetMapping("/charity/ping")
    @PreAuthorize("hasRole('CHARITY_ORG')")
    public Map<String, Object> charityPing(@AuthenticationPrincipal UserPrincipal principal) {
        return Map.of("role", principal.getRole().name(), "kycStatus", principal.getKycStatus().name());
    }
}
