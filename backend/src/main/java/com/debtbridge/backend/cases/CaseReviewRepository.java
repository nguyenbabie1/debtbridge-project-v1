package com.debtbridge.backend.cases;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CaseReviewRepository extends JpaRepository<CaseReview, Long> {

    @EntityGraph(attributePaths = "admin")
    List<CaseReview> findBySupportCaseIdOrderByCreatedAtDesc(Long caseId);
}
