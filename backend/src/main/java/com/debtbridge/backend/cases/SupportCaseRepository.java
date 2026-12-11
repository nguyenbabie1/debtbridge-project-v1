package com.debtbridge.backend.cases;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SupportCaseRepository extends JpaRepository<SupportCase, Long> {

    @EntityGraph(attributePaths = "recipient")
    List<SupportCase> findByRecipientIdOrderByCreatedAtDesc(Long recipientId);

    @EntityGraph(attributePaths = "recipient")
    List<SupportCase> findByStatusOrderByRiskScoreDescCreatedAtAsc(CaseStatus status);

    @EntityGraph(attributePaths = "recipient")
    List<SupportCase> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = "recipient")
    Optional<SupportCase> findWithRecipientById(Long id);

    long countByRecipientIdAndStatusIn(Long recipientId, Collection<CaseStatus> statuses);

    long countByRecipientIdAndCreatedAtAfter(Long recipientId, OffsetDateTime since);

    boolean existsByTitleIgnoreCaseAndIdNot(String title, Long excludeId);

    boolean existsByTitleIgnoreCase(String title);
}
