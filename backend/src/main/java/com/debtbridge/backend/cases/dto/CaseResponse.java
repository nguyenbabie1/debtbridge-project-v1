package com.debtbridge.backend.cases.dto;

import com.debtbridge.backend.cases.CaseCategory;
import com.debtbridge.backend.cases.CaseStatus;
import com.debtbridge.backend.cases.CaseType;
import com.debtbridge.backend.cases.PiiMasker;
import com.debtbridge.backend.cases.SupportCase;
import com.debtbridge.backend.user.UserRole;

import java.time.OffsetDateTime;
import java.util.List;

public record CaseResponse(
        Long id,
        Long recipientId,
        String recipientName,
        String recipientPhoneMasked,
        UserRole recipientRole,
        CaseType caseType,
        CaseCategory category,
        String title,
        String story,
        String provinceDistrict,
        Long targetAmount,
        Long currentAmount,
        int progressPercent,
        OffsetDateTime deadlineAt,
        CaseStatus status,
        Integer riskScore,
        List<String> riskFlags,
        String latestReviewNote,
        List<CaseDocumentResponse> documents,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static CaseResponse forOwnerOrAdmin(
            SupportCase c,
            String latestReviewNote,
            List<CaseDocumentResponse> documents
    ) {
        int pct = c.getTargetAmount() > 0
                ? (int) Math.min(100, Math.round((c.getCurrentAmount() * 100.0) / c.getTargetAmount()))
                : 0;
        return new CaseResponse(
                c.getId(),
                c.getRecipient().getId(),
                c.getRecipient().getFullName(),
                PiiMasker.maskPhone(c.getRecipient().getPhone()),
                c.getRecipient().getRole(),
                c.getCaseType(),
                c.getCategory(),
                c.getTitle(),
                c.getStory(),
                c.getProvinceDistrict(),
                c.getTargetAmount(),
                c.getCurrentAmount(),
                pct,
                c.getDeadlineAt(),
                c.getStatus(),
                c.getRiskScore(),
                c.getRiskFlags(),
                latestReviewNote,
                documents,
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    public static CaseResponse forPublicView(
            SupportCase c,
            List<CaseDocumentResponse> documents
    ) {
        int pct = c.getTargetAmount() > 0
                ? (int) Math.min(100, Math.round((c.getCurrentAmount() * 100.0) / c.getTargetAmount()))
                : 0;
        return new CaseResponse(
                c.getId(),
                c.getRecipient().getId(),
                c.getRecipient().getFullName(),
                PiiMasker.maskPhone(c.getRecipient().getPhone()),
                c.getRecipient().getRole(),
                c.getCaseType(),
                c.getCategory(),
                PiiMasker.maskSensitiveText(c.getTitle()),
                PiiMasker.maskSensitiveText(c.getStory()),
                PiiMasker.maskAddress(c.getProvinceDistrict()),
                c.getTargetAmount(),
                c.getCurrentAmount(),
                pct,
                c.getDeadlineAt(),
                c.getStatus(),
                null,
                List.of(),
                null,
                documents,
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }
}
