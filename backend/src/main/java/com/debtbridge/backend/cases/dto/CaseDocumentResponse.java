package com.debtbridge.backend.cases.dto;

import com.debtbridge.backend.cases.CaseDocument;
import com.debtbridge.backend.cases.DocumentType;

import java.time.OffsetDateTime;

public record CaseDocumentResponse(
        Long id,
        DocumentType docType,
        String fileName,
        String contentType,
        Long fileSizeBytes,
        String downloadUrl,
        OffsetDateTime createdAt
) {
    public static CaseDocumentResponse of(CaseDocument doc, String downloadUrl) {
        return new CaseDocumentResponse(
                doc.getId(),
                doc.getDocType(),
                doc.getFileName(),
                doc.getContentType(),
                doc.getFileSizeBytes(),
                downloadUrl,
                doc.getCreatedAt()
        );
    }
}
