package com.debtbridge.backend.cases;

import com.debtbridge.backend.kyc.KycTextNormalizer;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CaseFraudDetectionService {

    private static final long HIGH_AMOUNT_THRESHOLD = 200_000_000L;

    private static final List<String> PROHIBITED_KEYWORDS = List.of(
            "CO BAC", "CA DO", "LO DE", "TAI XIU", "CASINO",
            "TIN DUNG DEN", "APP VAY", "FOREX", "TIEN AO", "CRYPTO", "GAME DOI THUONG"
    );

    public record FraudAssessment(int riskScore, List<String> riskFlags) {
    }

    private final SupportCaseRepository caseRepository;
    private final CaseDocumentRepository documentRepository;

    public FraudAssessment evaluate(
            Long recipientId,
            Long excludeCaseId,
            String title,
            String story,
            long targetAmount
    ) {
        int score = 0;
        List<String> flags = new ArrayList<>();

        // Rule 1: Account already has active open cases
        long activeCount = caseRepository.countByRecipientIdAndStatusIn(
                recipientId,
                EnumSet.of(CaseStatus.PENDING_REVIEW, CaseStatus.NEED_INFO, CaseStatus.APPROVED)
        );
        long effectiveActive = (excludeCaseId != null && activeCount > 0) ? activeCount - 1 : activeCount;
        if (effectiveActive >= 1) {
            score += 35;
            flags.add("MULTIPLE_ACTIVE_CASES: Tài khoản đang có hồ sơ khác chưa hoàn thành.");
        }

        // Rule 2: Rapid repeated submissions in the last 24 hours
        long recentCount = caseRepository.countByRecipientIdAndCreatedAtAfter(
                recipientId,
                OffsetDateTime.now().minusHours(24)
        );
        if ((excludeCaseId == null && recentCount >= 2) || (excludeCaseId != null && recentCount >= 3)) {
            score += 25;
            flags.add("RAPID_RESUBMISSION: Gửi lặp nhiều hồ sơ trong vòng 24 giờ.");
        }

        // Rule 3: Duplicate title / content across cases
        boolean duplicateTitle = (excludeCaseId == null)
                ? caseRepository.existsByTitleIgnoreCase(title.trim())
                : caseRepository.existsByTitleIgnoreCaseAndIdNot(title.trim(), excludeCaseId);
        if (duplicateTitle) {
            score += 35;
            flags.add("DUPLICATE_CONTENT: Tiêu đề hồ sơ bị trùng với hồ sơ khác trong hệ thống.");
        }

        // Rule 4: Prohibited debt keywords (gambling, illegal lending, speculative trading)
        String normalizedContent = KycTextNormalizer.normalizeVietnameseName(title + " " + story);
        for (String kw : PROHIBITED_KEYWORDS) {
            if (normalizedContent.contains(kw)) {
                score += 50;
                flags.add("PROHIBITED_DEBT_KEYWORD: Phát hiện từ khóa thuộc danh mục nợ cấm (" + kw + ").");
                break;
            }
        }

        // Rule 5: Unusually high target amount
        if (targetAmount > HIGH_AMOUNT_THRESHOLD) {
            score += 20;
            flags.add("HIGH_TARGET_AMOUNT: Mức tiền kêu gọi vượt ngưỡng 200.000.000 VNĐ cần thẩm định kỹ.");
        }

        return new FraudAssessment(score, flags);
    }

    public boolean isDuplicateDocument(Long caseId, String fileName, long fileSizeBytes) {
        return documentRepository.existsByFileNameIgnoreCaseAndFileSizeBytesAndSupportCaseIdNot(
                fileName,
                fileSizeBytes,
                caseId
        );
    }
}
