package com.debtbridge.backend.kyc.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record KycReviewRequest(
        @NotNull(message = "Quyết định duyệt không được để trống")
        ReviewDecision decision,

        @Size(max = 500, message = "Lý do tối đa 500 ký tự")
        String rejectionReason
) {
    public enum ReviewDecision {
        APPROVED,
        REJECTED
    }
}
