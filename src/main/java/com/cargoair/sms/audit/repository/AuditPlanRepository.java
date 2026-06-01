package com.cargoair.sms.audit.repository;

import com.cargoair.sms.audit.domain.AuditPlanEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AuditPlanRepository extends JpaRepository<AuditPlanEntity, Long> {

    Optional<AuditPlanEntity> findByPlanNo(String planNo);

    List<AuditPlanEntity> findByDeletedFlagOrderByCreatedAtDesc(Integer deletedFlag);
}
