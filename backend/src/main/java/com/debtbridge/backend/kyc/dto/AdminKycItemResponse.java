package com.debtbridge.backend.kyc.dto;

import com.debtbridge.backend.kyc.KycType;
import com.debtbridge.backend.kyc.KycVerification;
import com.debtbridge.backend.kyc.KycVerificationStatus;
import com.debtbridge.backend.user.UserRole;

import java.time.OffsetDateTime;

public record AdminKycItemResponse(
        Long id,
        Long userId,
        String userEmail,
        String userPhone,
        UserRole userRole,
        KycType kycType,
        String orgName,
        String orgLicenseNumber,
        String fullNameOnId,
        String cccdMasked,
        String bankName,
        String bankAccountNumber,
        String bankAccountHolder,
        KycVerificationStatus status,
        String rejectionReason,
        OffsetDateTime submittedAt,
        OffsetDateTime reviewedAt
) {
    public static AdminKycItemResponse from(KycVerification v) {
        return new AdminKycItemResponse(
                v.getId(),
                v.getUser().getId(),
                v.getUser().getEmail(),
                v.getUser().getPhone(),
                v.getUser().getRole(),
                v.getKycType(),
                v.getOrgName(),
                v.getOrgLicenseNumber(),
                v.getFullNameOnId(),
                "********" + v.getCccdLast4(),
                v.getBankName(),
                v.getBankAccountNumber(),
                v.getBankAccountHolder(),
                v.getStatus(),
                v.getRejectionReason(),
                v.getCreatedAt(),
                v.getReviewedAt()
        );
    }
}
