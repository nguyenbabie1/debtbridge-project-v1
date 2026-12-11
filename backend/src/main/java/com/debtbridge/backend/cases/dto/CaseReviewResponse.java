package com.debtbridge.backend.cases.dto;

import com.debtbridge.backend.cases.CaseReview;
import com.debtbridge.backend.cases.CaseStatus;

import java.time.OffsetDateTime;
import java.util.Map;

public record CaseReviewResponse(
        Long id,
        Long adminId,
        String adminName,
        CaseStatus decision,
        Map<String, Boolean> checklistResult,
        String note,
        OffsetDateTime createdAt
) {
    public static CaseReviewResponse from(CaseReview r) {
        return new CaseReviewResponse(
                r.getId(),
                r.getAdmin().getId(),
                r.getAdmin().getFullName(),
                r.getDecision(),
                r.getChecklistResult(),
                r.getNote(),
                r.getCreatedAt()
        );
    }
}
