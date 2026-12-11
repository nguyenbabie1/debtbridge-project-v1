package com.debtbridge.backend.auth.dto;

import com.debtbridge.backend.user.KycStatus;
import com.debtbridge.backend.user.User;
import com.debtbridge.backend.user.UserRole;

public record UserProfileResponse(
        Long id,
        String email,
        String phone,
        String fullName,
        UserRole role,
        KycStatus kycStatus,
        Long unverifiedDonatedTotal,
        String kycRejectionReason
) {
    public static UserProfileResponse from(User user) {
        return from(user, null);
    }

    public static UserProfileResponse from(User user, String kycRejectionReason) {
        return new UserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getPhone(),
                user.getFullName(),
                user.getRole(),
                user.getKycStatus(),
                user.getUnverifiedDonatedTotal(),
                kycRejectionReason
        );
    }
}
