package com.cargoair.sms.audit.repository;

import com.cargoair.sms.audit.domain.AuditFindingEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AuditFindingRepository extends JpaRepository<AuditFindingEntity, Long> {

    Optional<AuditFindingEntity> findByFindingNo(String findingNo);

    List<AuditFindingEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);

    List<AuditFindingEntity> findByExecutionIdOrderByCreatedAtAsc(Long executionId);

    List<AuditFindingEntity> findByFindingNoIn(Collection<String> findingNos);
}
