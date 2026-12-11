package com.debtbridge.backend.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "debtbridge.storage")
public record StorageProperties(
        String endpoint,
        String accessKey,
        String secretKey,
        Bucket bucket
) {
    public record Bucket(
            String privateKyc,
            String publicEvidence
    ) {
    }
}
