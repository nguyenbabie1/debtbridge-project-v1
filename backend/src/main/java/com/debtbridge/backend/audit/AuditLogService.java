package com.debtbridge.backend.audit;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public void record(
            Long actorId,
            String actorRole,
            String action,
            String targetType,
            Long targetId,
            Map<String, Object> metadata,
            String ipAddress
    ) {
        AuditLog entry = AuditLog.builder()
                .actorId(actorId)
                .actorRole(actorRole)
                .action(action)
                .targetType(targetType)
                .targetId(targetId)
                .metadata(metadata == null ? Map.of() : metadata)
                .ipAddress(ipAddress)
                .build();
        auditLogRepository.save(entry);
    }
}
