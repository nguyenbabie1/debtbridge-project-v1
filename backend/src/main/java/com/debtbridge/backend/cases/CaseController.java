package com.debtbridge.backend.cases;

import com.debtbridge.backend.cases.dto.CaseDocumentResponse;
import com.debtbridge.backend.cases.dto.CaseResponse;
import com.debtbridge.backend.cases.dto.CaseUpsertRequest;
import com.debtbridge.backend.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/cases")
@PreAuthorize("hasAnyRole('RECIPIENT', 'CHARITY_ORG')")
@RequiredArgsConstructor
public class CaseController {

    private final CaseService caseService;

    @PostMapping
    public ResponseEntity<CaseResponse> createCase(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CaseUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        CaseResponse created = caseService.createCase(principal.getId(), request, httpRequest.getRemoteAddr());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<CaseResponse> updateCase(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody CaseUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        CaseResponse updated = caseService.updateCase(principal.getId(), id, request, httpRequest.getRemoteAddr());
        return ResponseEntity.ok(updated);
    }

    @PostMapping(value = "/{id}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<List<CaseDocumentResponse>> uploadDocuments(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam(value = "docType", required = false, defaultValue = "OTHER") DocumentType docType,
            @RequestPart("files") List<MultipartFile> files,
            HttpServletRequest httpRequest
    ) {
        List<CaseDocumentResponse> uploaded = caseService.uploadDocuments(
                principal.getId(), id, docType, files, httpRequest.getRemoteAddr()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(uploaded);
    }

    @GetMapping("/my")
    public ResponseEntity<List<CaseResponse>> getMyCases(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(caseService.getMyCases(principal.getId()));
    }
}
