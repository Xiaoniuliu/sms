package com.cargoair.sms.audit.repository;

import com.cargoair.sms.audit.domain.AuditRecheckEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditRecheckRepository extends JpaRepository<AuditRecheckEntity, Long> {

    List<AuditRecheckEntity> findByFindingIdOrderByCreatedAtAsc(Long findingId);
}
