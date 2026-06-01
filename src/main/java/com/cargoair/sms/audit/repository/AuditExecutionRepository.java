package com.cargoair.sms.audit.repository;

import com.cargoair.sms.audit.domain.AuditExecutionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AuditExecutionRepository extends JpaRepository<AuditExecutionEntity, Long> {

    Optional<AuditExecutionEntity> findByExecutionNo(String executionNo);

    List<AuditExecutionEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);

    List<AuditExecutionEntity> findByPlanIdOrderByCreatedAtAsc(Long planId);
}
