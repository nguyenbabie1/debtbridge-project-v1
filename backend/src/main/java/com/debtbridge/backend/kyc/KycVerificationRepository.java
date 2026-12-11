package com.debtbridge.backend.kyc;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface KycVerificationRepository extends JpaRepository<KycVerification, Long> {

    boolean existsByCccdHashAndStatusIn(String cccdHash, Collection<KycVerificationStatus> statuses);

    Optional<KycVerification> findTopByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = "user")
    List<KycVerification> findByStatusOrderByCreatedAtAsc(KycVerificationStatus status);

    @EntityGraph(attributePaths = "user")
    List<KycVerification> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = "user")
    Optional<KycVerification> findWithUserById(Long id);
}
