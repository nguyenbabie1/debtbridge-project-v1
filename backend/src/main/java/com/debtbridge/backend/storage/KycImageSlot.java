package com.debtbridge.backend.storage;

public enum KycImageSlot {
    CCCD_FRONT("cccd-front"),
    CCCD_BACK("cccd-back"),
    SELFIE("selfie"),
    ORG_DOCUMENT("org-doc");

    private final String prefix;

    KycImageSlot(String prefix) {
        this.prefix = prefix;
    }

    public String prefix() {
        return prefix;
    }
}
