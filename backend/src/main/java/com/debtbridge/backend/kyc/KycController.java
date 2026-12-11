package com.debtbridge.backend.kyc;

import com.debtbridge.backend.kyc.dto.MyKycResponse;
import com.debtbridge.backend.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/kyc")
@RequiredArgsConstructor
public class KycController {

    private final KycService kycService;

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('RECIPIENT', 'CHARITY_ORG')")
    public ResponseEntity<MyKycResponse> getMyKyc(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(kycService.getMyKyc(principal.getId()));
    }

    @PostMapping(value = "/submit", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('RECIPIENT', 'CHARITY_ORG')")
    public ResponseEntity<MyKycResponse> submitKyc(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("fullNameOnId") String fullNameOnId,
            @RequestParam("cccdNumber") String cccdNumber,
            @RequestParam(value = "orgName", required = false) String orgName,
            @RequestParam(value = "orgLicenseNumber", required = false) String orgLicenseNumber,
            @RequestParam(value = "bankName", required = false) String bankName,
            @RequestParam(value = "bankAccountNumber", required = false) String bankAccountNumber,
            @RequestParam(value = "bankAccountHolder", required = false) String bankAccountHolder,
            @RequestParam(value = "consentAccepted", defaultValue = "false") boolean consentAccepted,
            @RequestPart("idFront") MultipartFile idFront,
            @RequestPart("idBack") MultipartFile idBack,
            @RequestPart("selfie") MultipartFile selfie,
            @RequestPart(value = "orgDocument", required = false) MultipartFile orgDocument,
            HttpServletRequest httpRequest
    ) {
        MyKycResponse response = kycService.submitKyc(
                principal.getId(),
                fullNameOnId,
                cccdNumber,
                orgName,
                orgLicenseNumber,
                bankName,
                bankAccountNumber,
                bankAccountHolder,
                consentAccepted,
                idFront,
                idBack,
                selfie,
                orgDocument,
                httpRequest.getRemoteAddr()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
