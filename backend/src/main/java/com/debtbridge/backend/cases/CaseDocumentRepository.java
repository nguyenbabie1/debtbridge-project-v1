package com.debtbridge.backend.cases;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CaseDocumentRepository extends JpaRepository<CaseDocument, Long> {

    List<CaseDocument> findBySupportCaseIdOrderByCreatedAtAsc(Long caseId);

    long countBySupportCaseId(Long caseId);

    boolean existsByFileNameIgnoreCaseAndFileSizeBytesAndSupportCaseIdNot(
            String fileName,
            Long fileSizeBytes,
            Long excludeCaseId
    );
}
