package com.debtbridge.backend.cases.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record CaseReviewRequest(
        @NotNull(message = "Quyết định thẩm định không được để trống")
        ReviewDecision decision,

        Map<String, Boolean> checklistResult,

        @Size(max = 1000, message = "Ghi chú/Lý do tối đa 1000 ký tự")
        String note
) {
    public enum ReviewDecision {
        APPROVED,
        NEED_INFO,
        REJECTED,
        SUSPENDED
    }
}
