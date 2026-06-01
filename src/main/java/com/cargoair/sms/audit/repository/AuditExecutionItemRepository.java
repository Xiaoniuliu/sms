package com.cargoair.sms.audit.repository;

import com.cargoair.sms.audit.domain.AuditExecutionItemEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AuditExecutionItemRepository extends JpaRepository<AuditExecutionItemEntity, Long> {

    List<AuditExecutionItemEntity> findByExecutionIdOrderByIdAsc(Long executionId);

    Optional<AuditExecutionItemEntity> findByExecutionIdAndItemNo(Long executionId, String itemNo);
}
