package com.debtbridge.backend.cases;

import com.debtbridge.backend.cases.dto.AdminCaseDetailResponse;
import com.debtbridge.backend.cases.dto.CaseResponse;
import com.debtbridge.backend.cases.dto.CaseReviewRequest;
import com.debtbridge.backend.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/cases")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminCaseController {

    private final CaseService caseService;

    @GetMapping
    public ResponseEntity<List<CaseResponse>> listCases(
            @RequestParam(value = "status", required = false) CaseStatus status
    ) {
        return ResponseEntity.ok(caseService.listForAdmin(status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdminCaseDetailResponse> getCaseDetail(@PathVariable Long id) {
        return ResponseEntity.ok(caseService.getAdminCaseDetail(id));
    }

    @PatchMapping("/{id}/review")
    public ResponseEntity<AdminCaseDetailResponse> reviewCase(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal admin,
            @Valid @RequestBody CaseReviewRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(caseService.reviewCase(id, admin.getId(), request, httpRequest.getRemoteAddr()));
    }
}
