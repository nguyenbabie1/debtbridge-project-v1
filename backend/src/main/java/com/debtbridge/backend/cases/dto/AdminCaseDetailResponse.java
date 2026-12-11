package com.debtbridge.backend.cases.dto;

import java.util.List;

public record AdminCaseDetailResponse(
        CaseResponse caseInfo,
        List<ChecklistItem> requiredChecklist,
        List<CaseReviewResponse> reviewHistory
) {
    public record ChecklistItem(String code, String label) {
    }
}
