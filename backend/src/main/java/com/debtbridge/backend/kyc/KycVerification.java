package com.debtbridge.backend.kyc;

import com.debtbridge.backend.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;

@Entity
@Table(name = "kyc_verifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KycVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "kyc_type", nullable = false)
    @Builder.Default
    private KycType kycType = KycType.INDIVIDUAL;

    @Column(name = "org_name")
    private String orgName;

    @Column(name = "org_license_number")
    private String orgLicenseNumber;

    @Column(name = "org_document_object_key")
    private String orgDocumentObjectKey;

    @Column(name = "full_name_on_id", nullable = false)
    private String fullNameOnId;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "cccd_hash", nullable = false, length = 64, columnDefinition = "bpchar(64)")
    private String cccdHash;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "cccd_last4", nullable = false, length = 4, columnDefinition = "bpchar(4)")
    private String cccdLast4;

    @Column(name = "bank_name")
    private String bankName;

    @Column(name = "bank_account_number")
    private String bankAccountNumber;

    @Column(name = "bank_account_holder")
    private String bankAccountHolder;

    @Column(name = "daily_verification_code", nullable = false)
    private String dailyVerificationCode;

    @Column(name = "id_front_object_key", nullable = false)
    private String idFrontObjectKey;

    @Column(name = "id_back_object_key", nullable = false)
    private String idBackObjectKey;

    @Column(name = "selfie_object_key", nullable = false)
    private String selfieObjectKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private KycVerificationStatus status = KycVerificationStatus.PENDING;

    @Column(name = "rejection_reason")
    private String rejectionReason;

    @Column(name = "reviewed_by")
    private Long reviewedBy;

    @Column(name = "reviewed_at")
    private OffsetDateTime reviewedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }
}
