package com.debtbridge.backend.kyc.dto;

import com.debtbridge.backend.kyc.KycType;
import com.debtbridge.backend.kyc.KycVerification;
import com.debtbridge.backend.user.KycStatus;

import java.time.OffsetDateTime;

public record MyKycResponse(
        KycStatus kycStatus,
        KycType expectedKycType,
        String dailyVerificationCode,
        SubmissionSummary latestSubmission
) {
    public record SubmissionSummary(
            Long id,
            KycType kycType,
            String orgName,
            String orgLicenseNumber,
            String fullNameOnId,
            String cccdMasked,
            String bankName,
            String bankAccountNumber,
            String bankAccountHolder,
            String dailyVerificationCode,
            String status,
            String rejectionReason,
            OffsetDateTime submittedAt,
            OffsetDateTime reviewedAt
    ) {
        public static SubmissionSummary from(KycVerification v) {
            return new SubmissionSummary(
                    v.getId(),
                    v.getKycType(),
                    v.getOrgName(),
                    v.getOrgLicenseNumber(),
                    v.getFullNameOnId(),
                    "********" + v.getCccdLast4(),
                    v.getBankName(),
                    v.getBankAccountNumber(),
                    v.getBankAccountHolder(),
                    v.getDailyVerificationCode(),
                    v.getStatus().name(),
                    v.getRejectionReason(),
                    v.getCreatedAt(),
                    v.getReviewedAt()
            );
        }
    }
}
