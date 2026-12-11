package com.debtbridge.backend.kyc.dto;

import com.debtbridge.backend.kyc.KycType;
import com.debtbridge.backend.kyc.KycVerification;
import com.debtbridge.backend.kyc.KycVerificationStatus;
import com.debtbridge.backend.user.UserRole;

import java.time.OffsetDateTime;

public record AdminKycDetailResponse(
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
        String dailyVerificationCode,
        Boolean bankHolderMatchesIdName,
        String idFrontSignedUrl,
        String idBackSignedUrl,
        String selfieSignedUrl,
        String orgDocumentSignedUrl,
        int signedUrlExpiresInSeconds,
        KycVerificationStatus status,
        String rejectionReason,
        Long reviewedBy,
        OffsetDateTime submittedAt,
        OffsetDateTime reviewedAt
) {
    public static AdminKycDetailResponse of(
            KycVerification v,
            Boolean nameMatch,
            String idFrontUrl,
            String idBackUrl,
            String selfieUrl,
            String orgDocUrl,
            int expiresInSeconds
    ) {
        return new AdminKycDetailResponse(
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
                v.getDailyVerificationCode(),
                nameMatch,
                idFrontUrl,
                idBackUrl,
                selfieUrl,
                orgDocUrl,
                expiresInSeconds,
                v.getStatus(),
                v.getRejectionReason(),
                v.getReviewedBy(),
                v.getCreatedAt(),
                v.getReviewedAt()
        );
    }
}
