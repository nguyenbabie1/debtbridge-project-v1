package com.debtbridge.backend.kyc;

import com.debtbridge.backend.kyc.dto.AdminKycDetailResponse;
import com.debtbridge.backend.kyc.dto.AdminKycItemResponse;
import com.debtbridge.backend.kyc.dto.KycReviewRequest;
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
@RequestMapping("/api/admin/kyc")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminKycController {

    private final KycService kycService;

    @GetMapping
    public ResponseEntity<List<AdminKycItemResponse>> listKyc(
            @RequestParam(value = "status", required = false) KycVerificationStatus status
    ) {
        return ResponseEntity.ok(kycService.listForAdmin(status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdminKycDetailResponse> getKycDetail(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal admin,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(kycService.getDetailForAdmin(id, admin.getId(), httpRequest.getRemoteAddr()));
    }

    @PatchMapping("/{id}/review")
    public ResponseEntity<AdminKycItemResponse> reviewKyc(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal admin,
            @Valid @RequestBody KycReviewRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(kycService.reviewKyc(id, admin.getId(), request, httpRequest.getRemoteAddr()));
    }
}
