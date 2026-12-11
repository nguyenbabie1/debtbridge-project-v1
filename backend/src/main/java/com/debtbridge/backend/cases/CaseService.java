package com.debtbridge.backend.cases;

import com.debtbridge.backend.audit.AuditLogService;
import com.debtbridge.backend.cases.dto.AdminCaseDetailResponse;
import com.debtbridge.backend.cases.dto.CaseDocumentResponse;
import com.debtbridge.backend.cases.dto.CaseResponse;
import com.debtbridge.backend.cases.dto.CaseReviewRequest;
import com.debtbridge.backend.cases.dto.CaseReviewResponse;
import com.debtbridge.backend.cases.dto.CaseUpsertRequest;
import com.debtbridge.backend.common.ApiException;
import com.debtbridge.backend.storage.CaseEvidenceStorageService;
import com.debtbridge.backend.user.KycStatus;
import com.debtbridge.backend.user.User;
import com.debtbridge.backend.user.UserRepository;
import com.debtbridge.backend.user.UserRole;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CaseService {

    private final SupportCaseRepository caseRepository;
    private final CaseDocumentRepository documentRepository;
    private final CaseReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final CaseFraudDetectionService fraudDetectionService;
    private final CaseEvidenceStorageService evidenceStorageService;
    private final AuditLogService auditLogService;

    @Transactional
    public CaseResponse createCase(Long userId, CaseUpsertRequest req, String ipAddress) {
        User owner = requireApprovedKycOwner(userId);
        validateCaseTypeForRole(owner.getRole(), req.caseType());

        CaseFraudDetectionService.FraudAssessment fraud = fraudDetectionService.evaluate(
                userId, null, req.title(), req.story(), req.targetAmount()
        );

        SupportCase entity = SupportCase.builder()
                .recipient(owner)
                .caseType(req.caseType())
                .category(req.category())
                .title(req.title().trim())
                .story(req.story().trim())
                .provinceDistrict(req.provinceDistrict().trim())
                .targetAmount(req.targetAmount())
                .currentAmount(0L)
                .deadlineAt(req.deadlineAt())
                .status(CaseStatus.PENDING_REVIEW)
                .riskScore(fraud.riskScore())
                .riskFlags(fraud.riskFlags())
                .build();

        SupportCase saved = caseRepository.save(entity);

        auditLogService.record(
                owner.getId(),
                owner.getRole().name(),
                "CREATE_CASE",
                "CASE",
                saved.getId(),
                Map.of("targetAmount", saved.getTargetAmount(), "riskScore", saved.getRiskScore()),
                ipAddress
        );

        return CaseResponse.forOwnerOrAdmin(saved, null, List.of());
    }

    @Transactional
    public CaseResponse updateCase(Long userId, Long caseId, CaseUpsertRequest req, String ipAddress) {
        User owner = requireApprovedKycOwner(userId);
        SupportCase existing = caseRepository.findWithRecipientById(caseId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CASE_NOT_FOUND", "Không tìm thấy hồ sơ."));

        if (!existing.getRecipient().getId().equals(owner.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Bạn không có quyền chỉnh sửa hồ sơ này.");
        }
        if (existing.getStatus() != CaseStatus.PENDING_REVIEW && existing.getStatus() != CaseStatus.NEED_INFO) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "CASE_NOT_EDITABLE",
                    "Chỉ có thể chỉnh sửa hồ sơ khi đang chờ thẩm định hoặc được yêu cầu bổ sung."
            );
        }

        validateCaseTypeForRole(owner.getRole(), req.caseType());

        CaseFraudDetectionService.FraudAssessment fraud = fraudDetectionService.evaluate(
                userId, existing.getId(), req.title(), req.story(), req.targetAmount()
        );

        // Preserve any previously detected duplicate-document risk flag across content updates
        List<String> mergedFlags = new ArrayList<>(fraud.riskFlags());
        int mergedScore = fraud.riskScore();
        if (existing.getRiskFlags() != null) {
            for (String prevFlag : existing.getRiskFlags()) {
                if (prevFlag.startsWith("DUPLICATE_DOCUMENT:") && !mergedFlags.contains(prevFlag)) {
                    mergedFlags.add(prevFlag);
                    mergedScore += 30;
                }
            }
        }

        existing.setCaseType(req.caseType());
        existing.setCategory(req.category());
        existing.setTitle(req.title().trim());
        existing.setStory(req.story().trim());
        existing.setProvinceDistrict(req.provinceDistrict().trim());
        existing.setTargetAmount(req.targetAmount());
        existing.setDeadlineAt(req.deadlineAt());
        existing.setStatus(CaseStatus.PENDING_REVIEW);
        existing.setRiskScore(mergedScore);
        existing.setRiskFlags(mergedFlags);

        SupportCase saved = caseRepository.save(existing);

        auditLogService.record(
                owner.getId(),
                owner.getRole().name(),
                "UPDATE_CASE",
                "CASE",
                saved.getId(),
                Map.of("status", saved.getStatus().name(), "riskScore", saved.getRiskScore()),
                ipAddress
        );

        return toOwnerResponse(saved);
    }

    @Transactional
    public List<CaseDocumentResponse> uploadDocuments(
            Long userId,
            Long caseId,
            DocumentType docType,
            List<MultipartFile> files,
            String ipAddress
    ) {
        User owner = requireApprovedKycOwner(userId);
        SupportCase existing = caseRepository.findWithRecipientById(caseId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CASE_NOT_FOUND", "Không tìm thấy hồ sơ."));

        if (!existing.getRecipient().getId().equals(owner.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Bạn không có quyền tải chứng từ cho hồ sơ này.");
        }

        DocumentType effectiveDocType = docType == null ? DocumentType.OTHER : docType;
        boolean allowedForReview = existing.getStatus() == CaseStatus.PENDING_REVIEW
                || existing.getStatus() == CaseStatus.NEED_INFO;
        boolean allowedSettlementOnApproved = existing.getStatus() == CaseStatus.APPROVED
                && effectiveDocType == DocumentType.SETTLEMENT_RECEIPT;
        if (!allowedForReview && !allowedSettlementOnApproved) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "CASE_UPLOAD_NOT_ALLOWED",
                    "Chỉ có thể tải chứng từ khi hồ sơ đang chờ thẩm định hoặc cần bổ sung (hoặc biên lai tất toán khi đã duyệt)."
            );
        }

        if (files == null || files.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EVIDENCE_FILE_REQUIRED", "Vui lòng chọn ít nhất 1 tệp chứng từ.");
        }
        if (files.size() > 10) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TOO_MANY_FILES", "Tối đa 10 tệp chứng từ cho mỗi lần tải lên.");
        }
        long existingCount = documentRepository.countBySupportCaseId(caseId);
        if (existingCount + files.size() > 20) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MAX_DOCUMENTS_EXCEEDED", "Mỗi hồ sơ chỉ được đính kèm tối đa 20 tệp chứng từ.");
        }

        List<CaseDocumentResponse> uploadedList = new ArrayList<>();
        List<String> uploadedObjectKeys = new ArrayList<>();
        boolean duplicateDocDetected = false;

        try {
            for (MultipartFile file : files) {
                CaseEvidenceStorageService.UploadedEvidence stored = evidenceStorageService.uploadEvidence(caseId, file);
                uploadedObjectKeys.add(stored.objectKey());

                if (fraudDetectionService.isDuplicateDocument(caseId, stored.safeFileName(), stored.sizeBytes())) {
                    duplicateDocDetected = true;
                }
                CaseDocument doc = documentRepository.save(CaseDocument.builder()
                        .supportCase(existing)
                        .docType(effectiveDocType)
                        .fileName(stored.safeFileName())
                        .contentType(stored.canonicalMime())
                        .fileSizeBytes(stored.sizeBytes())
                        .objectKey(stored.objectKey())
                        .isPublic(true)
                        .build());

                uploadedList.add(CaseDocumentResponse.of(doc, evidenceStorageService.createPresignedGetUrl(doc.getObjectKey())));
            }
        } catch (RuntimeException ex) {
            for (String key : uploadedObjectKeys) {
                evidenceStorageService.deleteSilently(key);
            }
            throw ex;
        }

        if (duplicateDocDetected) {
            List<String> updatedFlags = new ArrayList<>(existing.getRiskFlags());
            String dupFlag = "DUPLICATE_DOCUMENT: Phát hiện tệp chứng từ trùng tên và dung lượng với hồ sơ khác.";
            if (!updatedFlags.contains(dupFlag)) {
                updatedFlags.add(dupFlag);
                existing.setRiskFlags(updatedFlags);
                existing.setRiskScore(existing.getRiskScore() + 30);
                caseRepository.save(existing);
            }
        }

        auditLogService.record(
                owner.getId(),
                owner.getRole().name(),
                "UPLOAD_CASE_DOCUMENTS",
                "CASE",
                existing.getId(),
                Map.of(
                        "docType", effectiveDocType.name(),
                        "fileCount", uploadedList.size(),
                        "duplicateDetected", duplicateDocDetected
                ),
                ipAddress
        );

        return uploadedList;
    }

    @Transactional(readOnly = true)
    public List<CaseResponse> getMyCases(Long userId) {
        return caseRepository.findByRecipientIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toOwnerResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CaseResponse> listForAdmin(CaseStatus statusFilter) {
        List<SupportCase> cases = (statusFilter != null)
                ? caseRepository.findByStatusOrderByRiskScoreDescCreatedAtAsc(statusFilter)
                : caseRepository.findAllByOrderByCreatedAtDesc();

        return cases.stream().map(this::toOwnerResponse).toList();
    }

    @Transactional(readOnly = true)
    public AdminCaseDetailResponse getAdminCaseDetail(Long caseId) {
        SupportCase c = caseRepository.findWithRecipientById(caseId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CASE_NOT_FOUND", "Không tìm thấy hồ sơ."));

        List<CaseReviewResponse> history = reviewRepository.findBySupportCaseIdOrderByCreatedAtDesc(caseId)
                .stream()
                .map(CaseReviewResponse::from)
                .toList();

        return new AdminCaseDetailResponse(
                toOwnerResponse(c),
                buildChecklistForCaseType(c.getCaseType()),
                history
        );
    }

    @Transactional
    public AdminCaseDetailResponse reviewCase(Long caseId, Long adminId, CaseReviewRequest req, String ipAddress) {
        SupportCase c = caseRepository.findWithRecipientById(caseId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CASE_NOT_FOUND", "Không tìm thấy hồ sơ."));
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Không tìm thấy tài khoản Admin."));

        String cleanNote = req.note() == null ? "" : req.note().trim();
        CaseStatus targetStatus = CaseStatus.valueOf(req.decision().name());
        validateReviewTransition(c.getStatus(), targetStatus);

        if ((targetStatus == CaseStatus.NEED_INFO || targetStatus == CaseStatus.REJECTED || targetStatus == CaseStatus.SUSPENDED)
                && cleanNote.isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "REVIEW_NOTE_REQUIRED",
                    "Vui lòng nhập lý do/hướng dẫn cụ thể khi Yêu cầu bổ sung, Từ chối hoặc Tạm ẩn hồ sơ."
            );
        }

        c.setStatus(targetStatus);
        caseRepository.save(c);

        CaseReview review = CaseReview.builder()
                .supportCase(c)
                .admin(admin)
                .decision(targetStatus)
                .checklistResult(req.checklistResult() == null ? Map.of() : req.checklistResult())
                .note(cleanNote.isEmpty() ? null : cleanNote)
                .build();
        reviewRepository.save(review);

        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("decision", targetStatus.name());
        meta.put("recipientId", c.getRecipient().getId());
        if (!cleanNote.isEmpty()) {
            meta.put("note", cleanNote);
        }

        auditLogService.record(
                adminId,
                "ADMIN",
                "REVIEW_CASE_" + targetStatus.name(),
                "CASE",
                c.getId(),
                meta,
                ipAddress
        );

        return getAdminCaseDetail(caseId);
    }

    private User requireApprovedKycOwner(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Không tìm thấy tài khoản."));
        if (user.getRole() != UserRole.RECIPIENT && user.getRole() != UserRole.CHARITY_ORG) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Chỉ Người cần giúp đỡ hoặc Tổ chức thiện nguyện mới được tạo hồ sơ.");
        }
        if (user.getKycStatus() != KycStatus.APPROVED) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "KYC_REQUIRED",
                    "Tài khoản chưa được xác minh KYC (APPROVED). Vui lòng hoàn tất xác minh danh tính trước khi tạo hồ sơ."
            );
        }
        return user;
    }

    private void validateCaseTypeForRole(UserRole role, CaseType caseType) {
        if (caseType == CaseType.CHARITY_GUARANTEED && role != UserRole.CHARITY_ORG) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "CHARITY_ROLE_REQUIRED",
                    "Chỉ Tổ chức thiện nguyện đã xác minh mới được đăng hồ sơ loại Tổ chức bảo lãnh."
            );
        }
    }

    private void validateReviewTransition(CaseStatus current, CaseStatus target) {
        if (current == CaseStatus.COMPLETED) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "INVALID_STATUS_TRANSITION",
                    "Hồ sơ đã hoàn thành không thể thay đổi trạng thái thẩm định."
            );
        }
        if (current == CaseStatus.REJECTED && target == CaseStatus.APPROVED) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "INVALID_STATUS_TRANSITION",
                    "Không thể duyệt công khai trực tiếp hồ sơ đã bị từ chối."
            );
        }
        if (current == CaseStatus.APPROVED && target == CaseStatus.NEED_INFO) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "INVALID_STATUS_TRANSITION",
                    "Hồ sơ đang công khai không thể chuyển sang Yêu cầu bổ sung; hãy dùng Tạm ẩn nếu cần rà soát."
            );
        }
    }

    private CaseResponse toOwnerResponse(SupportCase c) {
        List<CaseDocumentResponse> docs = documentRepository.findBySupportCaseIdOrderByCreatedAtAsc(c.getId())
                .stream()
                .map(d -> CaseDocumentResponse.of(d, evidenceStorageService.createPresignedGetUrl(d.getObjectKey())))
                .toList();

        String latestNote = reviewRepository.findBySupportCaseIdOrderByCreatedAtDesc(c.getId())
                .stream()
                .findFirst()
                .map(CaseReview::getNote)
                .orElse(null);

        return CaseResponse.forOwnerOrAdmin(c, latestNote, docs);
    }

    private List<AdminCaseDetailResponse.ChecklistItem> buildChecklistForCaseType(CaseType type) {
        List<AdminCaseDetailResponse.ChecklistItem> base = new ArrayList<>();
        base.add(new AdminCaseDetailResponse.ChecklistItem("KYC_VERIFIED", "Chủ hồ sơ đã đạt trạng thái KYC APPROVED."));
        base.add(new AdminCaseDetailResponse.ChecklistItem("AMOUNT_MATCHES_DOCS", "Mức tiền cần hỗ trợ khớp với chứng từ đính kèm."));
        base.add(new AdminCaseDetailResponse.ChecklistItem("NO_PROHIBITED_DEBT", "Không thuộc danh mục nợ cấm (cờ bạc, tín dụng đen, đầu tư rủi ro)."));
        if (type == CaseType.DEBT_REPAYMENT) {
            base.add(new AdminCaseDetailResponse.ChecklistItem("VALID_DEBT_CONTRACT", "Có hợp đồng vay/sao kê dư nợ hoặc giấy báo viện phí/học phí hợp pháp."));
        } else if (type == CaseType.CHARITY_GUARANTEED) {
            base.add(new AdminCaseDetailResponse.ChecklistItem("ORG_GUARANTEE_LETTER", "Có xác nhận bảo lãnh từ Tổ chức thiện nguyện đã xác minh."));
        } else {
            base.add(new AdminCaseDetailResponse.ChecklistItem("HARDSHIP_EVIDENCE", "Có giấy xác nhận hoàn cảnh khó khăn hoặc chứng từ minh chứng rõ ràng."));
        }
        return base;
    }
}
