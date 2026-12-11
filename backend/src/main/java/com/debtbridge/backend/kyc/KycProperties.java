package com.debtbridge.backend.kyc;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "debtbridge.kyc")
public record KycProperties(
        long maxUnverifiedDonation,
        String cccdPepper,
        String dailyCodeSecret
) {
}
