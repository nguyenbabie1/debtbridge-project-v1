package com.debtbridge.backend.kyc;

import com.debtbridge.backend.audit.AuditLogService;
import com.debtbridge.backend.common.ApiException;
import com.debtbridge.backend.kyc.dto.AdminKycDetailResponse;
import com.debtbridge.backend.kyc.dto.AdminKycItemResponse;
import com.debtbridge.backend.kyc.dto.KycReviewRequest;
import com.debtbridge.backend.kyc.dto.MyKycResponse;
import com.debtbridge.backend.storage.KycImageSlot;
import com.debtbridge.backend.storage.PrivateStorageService;
import com.debtbridge.backend.user.KycStatus;
import com.debtbridge.backend.user.User;
import com.debtbridge.backend.user.UserRepository;
import com.debtbridge.backend.user.UserRole;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Slf4j
@Service
@EnableConfigurationProperties(KycProperties.class)
@RequiredArgsConstructor
public class KycService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Pattern CCCD_PATTERN = Pattern.compile("^\\d{12}$");
    private static final Pattern BANK_ACCOUNT_PATTERN = Pattern.compile("^[A-Za-z0-9]{6,20}$");

    private final KycVerificationRepository kycRepository;
    private final UserRepository userRepository;
    private final PrivateStorageService privateStorageService;
    private final AuditLogService auditLogService;
    private final KycProperties kycProperties;

    @Transactional(readOnly = true)
    public MyKycResponse getMyKyc(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Không tìm thấy tài khoản."));

        KycType expectedType = resolveKycType(user.getRole());
        String dailyCode = KycTextNormalizer.generateDailyCode(userId, LocalDate.now(VN_ZONE), kycProperties.dailyCodeSecret());
        MyKycResponse.SubmissionSummary summary = kycRepository.findTopByUserIdOrderByCreatedAtDesc(userId)
                .map(MyKycResponse.SubmissionSummary::from)
                .orElse(null);

        return new MyKycResponse(user.getKycStatus(), expectedType, dailyCode, summary);
    }

    @Transactional
    public MyKycResponse submitKyc(
            Long userId,
            String fullNameOnId,
            String cccdNumber,
            String orgName,
            String orgLicenseNumber,
            String bankName,
            String bankAccountNumber,
            String bankAccountHolder,
            boolean consentAccepted,
            MultipartFile idFront,
            MultipartFile idBack,
            MultipartFile selfie,
            MultipartFile orgDocument,
            String ipAddress
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Không tìm thấy tài khoản."));

        if (user.getRole() != UserRole.RECIPIENT && user.getRole() != UserRole.CHARITY_ORG) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "KYC_NOT_REQUIRED_FOR_ROLE",
                    "Chỉ Người cần giúp đỡ (RECIPIENT) hoặc Tổ chức thiện nguyện (CHARITY_ORG) cần nộp hồ sơ KYC."
            );
        }

        if (user.getKycStatus() == KycStatus.APPROVED) {
            throw new ApiException(HttpStatus.CONFLICT, "KYC_ALREADY_APPROVED", "Tài khoản của bạn đã được xác minh KYC.");
        }
        if (user.getKycStatus() == KycStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "KYC_ALREADY_PENDING", "Hồ sơ KYC của bạn đang chờ kiểm duyệt viên xét duyệt.");
        }
        if (!consentAccepted) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CONSENT_REQUIRED", "Bạn cần đồng ý với điều khoản xử lý dữ liệu xác minh danh tính.");
        }

        KycType kycType = resolveKycType(user.getRole());
        String cleanName = trimOrEmpty(fullNameOnId);
        String cleanCccd = trimOrEmpty(cccdNumber);
        String cleanOrgName = trimOrNull(orgName);
        String cleanOrgLicense = trimOrNull(orgLicenseNumber);
        String cleanBankName = trimOrNull(bankName);
        String cleanBankAccount = trimOrNull(bankAccountNumber);
        String cleanBankHolder = trimOrNull(bankAccountHolder);

        if (cleanName.length() < 2 || cleanName.length() > 100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_FULL_NAME", "Họ tên trên CCCD phải từ 2 đến 100 ký tự.");
        }
        if (!CCCD_PATTERN.matcher(cleanCccd).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CCCD", "Số CCCD phải gồm đúng 12 chữ số.");
        }

        if (kycType == KycType.ORGANIZATION) {
            if (cleanOrgName == null || cleanOrgName.length() < 2 || cleanOrgName.length() > 150) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ORG_NAME", "Vui lòng nhập tên Tổ chức thiện nguyện (2-150 ký tự).");
            }
            if (cleanOrgLicense == null || cleanOrgLicense.length() < 3 || cleanOrgLicense.length() > 80) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ORG_LICENSE", "Vui lòng nhập mã số/số giấy phép hoạt động của tổ chức.");
            }
        }

        // Bank info is optional in v2.0 (no intermediate funds), but if provided it must be valid & match CCCD name
        boolean hasAnyBankField = cleanBankName != null || cleanBankAccount != null || cleanBankHolder != null;
        if (hasAnyBankField) {
            if (cleanBankName == null || cleanBankAccount == null || cleanBankHolder == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INCOMPLETE_BANK_INFO", "Nếu cung cấp thông tin ngân hàng, vui lòng nhập đủ Tên ngân hàng, STK và Tên chủ TK.");
            }
            if (!BANK_ACCOUNT_PATTERN.matcher(cleanBankAccount).matches()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_BANK_ACCOUNT", "Số tài khoản ngân hàng phải gồm 6 đến 20 ký tự chữ/số.");
            }
            String normalizedIdName = KycTextNormalizer.normalizeVietnameseName(cleanName);
            String normalizedHolder = KycTextNormalizer.normalizeVietnameseName(cleanBankHolder);
            if (kycType == KycType.INDIVIDUAL && !normalizedIdName.equals(normalizedHolder)) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "BANK_HOLDER_MISMATCH",
                        "Tên chủ tài khoản ngân hàng phải trùng khớp với Họ và tên trên CCCD."
                );
            }
        }

        // XM-01: Dedicated peppered HMAC-SHA256 of CCCD must be unique across PENDING & APPROVED submissions
        String cccdHash = KycTextNormalizer.hmacSha256Hex(cleanCccd, kycProperties.cccdPepper());
        boolean duplicateCccd = kycRepository.existsByCccdHashAndStatusIn(
                cccdHash,
                EnumSet.of(KycVerificationStatus.PENDING, KycVerificationStatus.APPROVED)
        );
        if (duplicateCccd) {
            log.warn("Blocked duplicate CCCD KYC submission for userId={}", userId);
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "DUPLICATE_CCCD",
                    "Số CCCD này đã được đăng ký xác minh ở một tài khoản khác."
            );
        }

        // Validate ALL required files BEFORE uploading any to MinIO
        PrivateStorageService.ValidatedImage validFront = privateStorageService.validateKycImage(KycImageSlot.CCCD_FRONT, idFront);
        PrivateStorageService.ValidatedImage validBack = privateStorageService.validateKycImage(KycImageSlot.CCCD_BACK, idBack);
        PrivateStorageService.ValidatedImage validSelfie = privateStorageService.validateKycImage(KycImageSlot.SELFIE, selfie);
        PrivateStorageService.ValidatedImage validOrgDoc = (kycType == KycType.ORGANIZATION)
                ? privateStorageService.validateKycDocument(KycImageSlot.ORG_DOCUMENT, orgDocument)
                : null;

        List<String> uploadedKeys = new ArrayList<>(4);
        try {
            String frontKey = privateStorageService.uploadValidatedImage(userId, validFront);
            uploadedKeys.add(frontKey);
            String backKey = privateStorageService.uploadValidatedImage(userId, validBack);
            uploadedKeys.add(backKey);
            String selfieKey = privateStorageService.uploadValidatedImage(userId, validSelfie);
            uploadedKeys.add(selfieKey);
            String orgDocKey = null;
            if (validOrgDoc != null) {
                orgDocKey = privateStorageService.uploadValidatedImage(userId, validOrgDoc);
                uploadedKeys.add(orgDocKey);
            }

            String dailyCode = KycTextNormalizer.generateDailyCode(userId, LocalDate.now(VN_ZONE), kycProperties.dailyCodeSecret());

            KycVerification verification = KycVerification.builder()
                    .user(user)
                    .kycType(kycType)
                    .orgName(cleanOrgName)
                    .orgLicenseNumber(cleanOrgLicense)
                    .orgDocumentObjectKey(orgDocKey)
                    .fullNameOnId(cleanName)
                    .cccdHash(cccdHash)
                    .cccdLast4(cleanCccd.substring(8))
                    .bankName(cleanBankName)
                    .bankAccountNumber(cleanBankAccount)
                    .bankAccountHolder(cleanBankHolder)
                    .dailyVerificationCode(dailyCode)
                    .idFrontObjectKey(frontKey)
                    .idBackObjectKey(backKey)
                    .selfieObjectKey(selfieKey)
                    .status(KycVerificationStatus.PENDING)
                    .build();

            KycVerification saved = kycRepository.save(verification);

            user.setKycStatus(KycStatus.PENDING);
            userRepository.save(user);

            Map<String, Object> auditMeta = new LinkedHashMap<>();
            auditMeta.put("kycType", kycType.name());
            auditMeta.put("cccdLast4", saved.getCccdLast4());
            if (cleanOrgName != null) {
                auditMeta.put("orgName", cleanOrgName);
            }

            auditLogService.record(
                    user.getId(),
                    user.getRole().name(),
                    "SUBMIT_KYC",
                    "KYC_VERIFICATION",
                    saved.getId(),
                    auditMeta,
                    ipAddress
            );

            return new MyKycResponse(user.getKycStatus(), kycType, dailyCode, MyKycResponse.SubmissionSummary.from(saved));
        } catch (RuntimeException ex) {
            for (String key : uploadedKeys) {
                privateStorageService.deleteQuietly(key);
            }
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public List<AdminKycItemResponse> listForAdmin(KycVerificationStatus statusFilter) {
        List<KycVerification> items = (statusFilter != null)
                ? kycRepository.findByStatusOrderByCreatedAtAsc(statusFilter)
                : kycRepository.findAllByOrderByCreatedAtDesc();

        return items.stream().map(AdminKycItemResponse::from).toList();
    }

    @Transactional
    public AdminKycDetailResponse getDetailForAdmin(Long kycId, Long adminId, String ipAddress) {
        KycVerification v = kycRepository.findWithUserById(kycId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "KYC_NOT_FOUND", "Không tìm thấy hồ sơ KYC."));

        Boolean nameMatch = null;
        if (v.getBankAccountHolder() != null && !v.getBankAccountHolder().isBlank()) {
            nameMatch = KycTextNormalizer.normalizeVietnameseName(v.getFullNameOnId())
                    .equals(KycTextNormalizer.normalizeVietnameseName(v.getBankAccountHolder()));
        }

        String frontUrl = privateStorageService.createKycPresignedGetUrl(v.getIdFrontObjectKey());
        String backUrl = privateStorageService.createKycPresignedGetUrl(v.getIdBackObjectKey());
        String selfieUrl = privateStorageService.createKycPresignedGetUrl(v.getSelfieObjectKey());
        String orgDocUrl = (v.getOrgDocumentObjectKey() != null && !v.getOrgDocumentObjectKey().isBlank())
                ? privateStorageService.createKycPresignedGetUrl(v.getOrgDocumentObjectKey())
                : null;

        auditLogService.record(
                adminId,
                "ADMIN",
                "VIEW_KYC_DETAIL",
                "KYC_VERIFICATION",
                v.getId(),
                Map.of("targetUserId", v.getUser().getId(), "kycType", v.getKycType().name()),
                ipAddress
        );

        return AdminKycDetailResponse.of(
                v,
                nameMatch,
                frontUrl,
                backUrl,
                selfieUrl,
                orgDocUrl,
                PrivateStorageService.SIGNED_URL_EXPIRY_MINUTES * 60
        );
    }

    @Transactional
    public AdminKycItemResponse reviewKyc(Long kycId, Long adminId, KycReviewRequest request, String ipAddress) {
        KycVerification v = kycRepository.findWithUserById(kycId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "KYC_NOT_FOUND", "Không tìm thấy hồ sơ KYC."));

        User targetUser = v.getUser();
        if (targetUser.getId().equals(adminId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "SELF_REVIEW_FORBIDDEN", "Quản trị viên không thể tự duyệt hồ sơ KYC của chính mình.");
        }
        if (v.getStatus() != KycVerificationStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "KYC_NOT_PENDING", "Hồ sơ KYC này đã được xử lý trước đó.");
        }

        String reason = trimOrEmpty(request.rejectionReason());

        if (request.decision() == KycReviewRequest.ReviewDecision.REJECTED) {
            if (reason.isEmpty()) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "REJECTION_REASON_REQUIRED",
                        "Vui lòng nhập lý do từ chối cụ thể để người dùng biết cách bổ sung."
                );
            }
            v.setStatus(KycVerificationStatus.REJECTED);
            v.setRejectionReason(reason);
            targetUser.setKycStatus(KycStatus.REJECTED);
        } else {
            v.setStatus(KycVerificationStatus.APPROVED);
            v.setRejectionReason(null);
            targetUser.setKycStatus(KycStatus.APPROVED);
        }

        v.setReviewedBy(adminId);
        v.setReviewedAt(OffsetDateTime.now());

        kycRepository.save(v);
        userRepository.save(targetUser);

        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("targetUserId", targetUser.getId());
        metadata.put("targetUserRole", targetUser.getRole().name());
        metadata.put("kycType", v.getKycType().name());
        metadata.put("decision", v.getStatus().name());
        if (!reason.isEmpty()) {
            metadata.put("rejectionReason", reason);
        }

        auditLogService.record(
                adminId,
                "ADMIN",
                v.getStatus() == KycVerificationStatus.APPROVED ? "APPROVE_KYC" : "REJECT_KYC",
                "KYC_VERIFICATION",
                v.getId(),
                metadata,
                ipAddress
        );

        return AdminKycItemResponse.from(v);
    }

    private KycType resolveKycType(UserRole role) {
        return role == UserRole.CHARITY_ORG ? KycType.ORGANIZATION : KycType.INDIVIDUAL;
    }

    private String trimOrEmpty(String s) {
        return s == null ? "" : s.trim();
    }

    private String trimOrNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
