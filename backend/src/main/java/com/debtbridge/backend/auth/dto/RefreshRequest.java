package com.debtbridge.backend.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RefreshRequest(
        @NotBlank(message = "Refresh token không được để trống")
        @Size(max = 2048, message = "Refresh token không hợp lệ")
        String refreshToken
) {
}
